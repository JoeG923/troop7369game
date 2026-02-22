#!/usr/bin/env node
import { spawn } from 'node:child_process';
import process from 'node:process';
import path from 'node:path';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const PORT = Number(process.env.GAME_TEST_PORT || 5182);
const URL = `http://127.0.0.1:${PORT}`;
const EXPECTED_TITLE = '6-7 Brain Rot CTF, by BSA Troop 7369';

function fail(message) {
  throw new Error(message);
}

function assert(condition, message) {
  if (!condition) fail(message);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function loadPlaywright() {
  try {
    return await import('playwright');
  } catch {
    const fallback = pathToFileURL(path.join(
      process.env.HOME || '',
      '.codex',
      'skills',
      'develop-web-game',
      'node_modules',
      'playwright',
      'index.mjs'
    )).href;
    return import(fallback);
  }
}

async function waitForHttp(url, timeoutMs = 10000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      // retry
    }
    await sleep(150);
  }
  fail(`Server did not start in time at ${url}`);
}

async function advanceFrames(page, frames) {
  await page.evaluate(async (count) => {
    for (let i = 0; i < count; i += 1) {
      if (typeof window.advanceTime === 'function') {
        await window.advanceTime(1000 / 60);
      }
    }
  }, frames);
}

async function getState(page) {
  const raw = await page.evaluate(() => window.render_game_to_text?.() || '{}');
  return JSON.parse(raw);
}

function playerByControl(state, control) {
  return (state.players || []).find((p) => p.control === control);
}

function dist(a, b) {
  return Math.hypot((a.x || 0) - (b.x || 0), (a.y || 0) - (b.y || 0));
}

async function main() {
  const server = spawn('python3', ['-m', 'http.server', String(PORT)], {
    cwd: process.cwd(),
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  server.stderr.on('data', (chunk) => {
    const text = String(chunk || '');
    if (text.toLowerCase().includes('error')) {
      process.stderr.write(text);
    }
  });

  try {
    await waitForHttp(URL);

    const { chromium } = await loadPlaywright();
    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });

    // Test 1: title and menu branding.
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    assert((await page.title()) === EXPECTED_TITLE, 'Page title mismatch.');
    const heading = await page.locator('#menu-screen h1').innerText();
    assert(heading.includes('6-7 Brain Rot CTF'), 'Menu heading did not update.');
    const menuText = await page.locator('#menu-screen').innerText();
    assert(menuText.includes('Keyboard:'), 'Menu should explain keyboard controls.');
    assert(menuText.includes('Controllers (Bluetooth or USB):'), 'Menu should explain controller support.');
    assert(
      menuText.includes('C1->P1') || menuText.includes('C1→P1'),
      'Menu should show controller-to-player mapping.'
    );

    // Test 2: countdown starts before gameplay.
    await page.selectOption('#menu-human-count', '2');
    await page.click('#start-btn');
    let state = await getState(page);
    assert(state.mode === 'countdown', 'Match should enter countdown mode first.');
    assert(state.countdown_seconds > 0, 'Countdown timer should be above zero.');
    await advanceFrames(page, 240);
    state = await getState(page);
    assert(state.mode === 'playing', 'Match should transition from countdown to playing.');

    // Test 3: unique hat assignment across players.
    const hats = new Set((state.players || []).map((p) => p.hat));
    assert(hats.size === 4, 'Players should have 4 unique hats.');

    // Test 3b: powerup guns must do meaningful damage (not equal to plain pistol).
    const powerProbe = await page.evaluate(() => window.__gameTestHooks?.probePowerWeaponDamage?.() || null);
    assert(powerProbe, 'Missing weapon damage probe from test hooks.');
    assert(powerProbe.pistolDamage > 0, 'Pistol should deal damage in probe.');
    assert(powerProbe.rifleDamage > powerProbe.pistolDamage, 'Rifle powerup should out-damage pistol per shot.');
    assert(powerProbe.scatterDamage > powerProbe.pistolDamage, 'Scatter powerup should out-damage pistol up close.');
    assert(powerProbe.minigunDamage > 0, 'Minigun powerup should deal damage.');

    // Test 3c: bots should not fire when every target is in an illegal half.
    const illegalBotShots = await page.evaluate(
      () => window.__gameTestHooks?.probeBotIllegalShotAttempts?.() ?? -1
    );
    assert(illegalBotShots === 0, `Bots fired illegally when they should hold fire (shots=${illegalBotShots}).`);

    // Test 3d: bots should stay active, cross lanes, and contest the map.
    const botEngagement = await page.evaluate(
      () => window.__gameTestHooks?.probeBotEngagementQuality?.() || null
    );
    assert(botEngagement, 'Missing bot engagement probe from test hooks.');
    assert(
      botEngagement.movingBots >= 3,
      `Bots are too passive (movingBots=${botEngagement.movingBots}).`
    );
    assert(
      botEngagement.offensiveCrossings >= 1,
      `Bots are not pressing offense (offensiveCrossings=${botEngagement.offensiveCrossings}).`
    );
    assert(
      botEngagement.shotsCreated >= 2,
      `Bots are not engaging enough (shotsCreated=${botEngagement.shotsCreated}).`
    );

    // Test 4: 4-human selection enables all four human slots.
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await page.selectOption('#menu-human-count', '4');
    await page.click('#start-btn');
    await advanceFrames(page, 260);
    state = await getState(page);
    const allHuman = (state.players || []).every((p) => p.controlled_by === 'human');
    assert(allHuman, '4-human mode did not mark all players human.');

    const moveTests = [
      { control: 'P1', key: 'w' },
      { control: 'P2', key: 'i' },
      { control: 'P3', key: 't' },
      { control: 'P4', key: 'Numpad8' },
    ];

    for (const test of moveTests) {
      const before = await getState(page);
      const beforePlayer = playerByControl(before, test.control);
      assert(beforePlayer, `Missing ${test.control} before movement test.`);
      await page.keyboard.down(test.key);
      await advanceFrames(page, 18);
      await page.keyboard.up(test.key);
      await advanceFrames(page, 6);
      const after = await getState(page);
      const afterPlayer = playerByControl(after, test.control);
      assert(afterPlayer, `Missing ${test.control} after movement test.`);
      assert(dist(beforePlayer, afterPlayer) > 20, `${test.control} did not move as expected.`);
    }

    // Test 5: 1-human mode keeps bots active but not sticky.
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await page.selectOption('#menu-human-count', '1');
    await page.click('#start-btn');
    await advanceFrames(page, 260);
    state = await getState(page);
    const humans = (state.players || []).filter((p) => p.controlled_by === 'human').length;
    assert(humans === 1, '1-human mode should produce exactly one human player.');

    await advanceFrames(page, 1200);
    state = await getState(page);
    const alive = (state.players || []).filter((p) => p.alive);
    let worstOverlap = 0;
    for (let i = 0; i < alive.length; i += 1) {
      for (let j = i + 1; j < alive.length; j += 1) {
        const overlap = Math.max(0, 34 - dist(alive[i], alive[j]));
        if (overlap > worstOverlap) worstOverlap = overlap;
      }
    }
    assert(worstOverlap < 3, `Players are still sticking together (overlap=${worstOverlap.toFixed(2)}).`);

    // Test 6: deterministic end screen render.
    await page.evaluate(() => {
      window.__gameTestHooks?.forceEnd('red', 'Automated test finish');
    });
    await page.waitForTimeout(120);
    const winnerText = await page.locator('#winner-text').innerText();
    const summaryText = await page.locator('#rating-text').innerText();
    assert(winnerText.includes('RED'), 'End screen winner text incorrect.');
    assert(summaryText.includes('Final score'), 'End screen summary should show final score.');

    fs.mkdirSync(path.join(process.cwd(), 'output', 'web-game', 'tests'), { recursive: true });
    await page.screenshot({ path: path.join(process.cwd(), 'output', 'web-game', 'tests', 'quality-pass.png') });

    await browser.close();
    console.log('PASS test_gameplay_quality');
  } finally {
    server.kill('SIGINT');
  }
}

main().catch((error) => {
  console.error(`FAIL test_gameplay_quality: ${error.message}`);
  process.exit(1);
});
