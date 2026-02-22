/*
  Brain Rot Capture - Main Game File
  ----------------------------------
  Think of this file as a movie script for the whole game.
  It defines:
  1) the rules (health, weapons, win condition),
  2) the actors (players, robots, bullets, pickups),
  3) how the world updates every frame,
  4) how everything gets drawn to the screen.
*/

// Canvas + UI elements from index.html.
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const canvasWrap = document.getElementById("canvas-wrap");
const fullscreenBtn = document.getElementById("fullscreen-btn");

const menuScreen = document.getElementById("menu-screen");
const resultScreen = document.getElementById("result-screen");
const startBtn = document.getElementById("start-btn");
const restartBtn = document.getElementById("restart-btn");
const winnerText = document.getElementById("winner-text");
const ratingText = document.getElementById("rating-text");
const blueScore = document.getElementById("blue-score");
const redScore = document.getElementById("red-score");
const roundStatus = document.getElementById("round-status");
const menuHumanCount = document.getElementById("menu-human-count");
const resultHumanCount = document.getElementById("result-human-count");
const menuHumanSummary = document.getElementById("menu-human-summary");
const resultHumanSummary = document.getElementById("result-human-summary");
const menuControllerStatus = document.getElementById("menu-controller-status");
const resultControllerStatus = document.getElementById("result-controller-status");

const WIDTH = canvas.width;
const HEIGHT = canvas.height;
const HALF = WIDTH * 0.5;
const FIXED_DT = 1 / 60;
const BASE_WIDTH = 180;
const BASE_TOP = 132;
const BASE_BOTTOM = HEIGHT - 132;
const WIN_COINS = 10;
const FLAG_RETURN_TIME = 8;
const RESPAWN_TIME = 3;
const MAX_HP = 100;
const START_COUNTDOWN = 3;
const GAME_TITLE = "6-7 Brain Rot CTF, by BSA Troop 7369";

// Team identity and map-side metadata.
const TEAM_META = {
  blue: {
    color: "#4ea9ff",
    body: "#d5ecff",
    baseX: 88,
    halfMin: 0,
    halfMax: HALF,
  },
  red: {
    color: "#ff6575",
    body: "#ffd8de",
    baseX: WIDTH - 88,
    halfMin: HALF,
    halfMax: WIDTH,
  },
};

const PLAYER_HATS = [
  { name: "Scout Cap", asset: "hat_blue_cap", color: "#57c1ff" },
  { name: "Field Helmet", asset: "hat_green_helmet", color: "#81d97e" },
  { name: "Comms Beret", asset: "hat_black_beret", color: "#3c3c47" },
  { name: "Desert Boonie", asset: "hat_tan_boonie", color: "#e2c87c" },
];

// Control presets for all 4 player slots.
const CONTROL_PROFILES = [
  {
    id: 0,
    label: "P1",
    keyboard: {
      left: ["a", "arrowleft"],
      right: ["d", "arrowright"],
      up: ["w", "arrowup"],
      down: ["s", "arrowdown"],
      shootKeys: [" "],
      shootCodes: ["Space"],
    },
    usesMouseAim: true,
    gamepadIndex: 0,
  },
  {
    id: 1,
    label: "P2",
    keyboard: {
      left: ["j"],
      right: ["l"],
      up: ["i"],
      down: ["k"],
      shootKeys: [],
      shootCodes: ["ShiftRight"],
    },
    usesMouseAim: false,
    gamepadIndex: 1,
  },
  {
    id: 2,
    label: "P3",
    keyboard: {
      left: ["f"],
      right: ["h"],
      up: ["t"],
      down: ["g"],
      shootKeys: ["y"],
      shootCodes: [],
    },
    usesMouseAim: false,
    gamepadIndex: 2,
  },
  {
    id: 3,
    label: "P4",
    keyboard: {
      left: [],
      right: [],
      up: [],
      down: [],
      shootKeys: [],
      shootCodes: ["Numpad0"],
      leftCodes: ["Numpad4"],
      rightCodes: ["Numpad6"],
      upCodes: ["Numpad8"],
      downCodes: ["Numpad5"],
    },
    usesMouseAim: false,
    gamepadIndex: 3,
  },
];

// Weapon stats table.
const WEAPON_CONFIGS = {
  pistol: {
    name: "Pistol",
    damage: 25,
    cooldown: 1,
    bulletSpeed: 640,
    spread: 0.01,
    pellets: 1,
    tracerColor: "#f2f6ff",
    recoil: 0.08,
  },
  rifle: {
    name: "Rifle",
    damage: 34,
    cooldown: 0.62,
    bulletSpeed: 760,
    spread: 0.02,
    pellets: 1,
    tracerColor: "#9fd1ff",
    recoil: 0.09,
  },
  scatter: {
    name: "Scatter",
    damage: 14,
    cooldown: 0.95,
    bulletSpeed: 580,
    spread: 0.26,
    pellets: 4,
    tracerColor: "#ffd6a8",
    recoil: 0.12,
  },
  minigun: {
    name: "Minigun",
    damage: 18,
    cooldown: 0.1,
    bulletSpeed: 700,
    spread: 0.06,
    pellets: 1,
    tracerColor: "#fff18d",
    recoil: 0.05,
  },
};

// Pickup behavior table.
const PICKUP_TYPES = {
  speed: { color: "#4cff88", respawn: 16, duration: 8 },
  rapid: { color: "#ffd16b", respawn: 16, duration: 8 },
  shield: { color: "#7af6ff", respawn: 18, duration: 0 },
  medkit: { color: "#ff7478", respawn: 13, duration: 0 },
  minigun: { color: "#ffb545", respawn: 28, duration: 10 },
  weapon_crate: { color: "#d3be8f", respawn: 20, duration: 14 },
};

// Generated image files used by the renderer.
const ASSET_FILES = {
  field_tile: "assets/generated/field_tile.png",
  flag_blue: "assets/generated/flag_blue.png",
  flag_red: "assets/generated/flag_red.png",
  coin_67: "assets/generated/coin_67.png",
  logo: "assets/generated/logo.png",
  face_blue_neutral: "assets/generated/face_blue_neutral.png",
  face_blue_flag: "assets/generated/face_blue_flag.png",
  face_blue_dead: "assets/generated/face_blue_dead.png",
  face_red_neutral: "assets/generated/face_red_neutral.png",
  face_red_flag: "assets/generated/face_red_flag.png",
  face_red_dead: "assets/generated/face_red_dead.png",
  gun_pistol: "assets/generated/gun_pistol.png",
  gun_rifle: "assets/generated/gun_rifle.png",
  gun_minigun: "assets/generated/gun_minigun.png",
  muzzle_flash: "assets/generated/muzzle_flash.png",
  hat_blue_cap: "assets/generated/hat_blue_cap.png",
  hat_green_helmet: "assets/generated/hat_green_helmet.png",
  hat_black_beret: "assets/generated/hat_black_beret.png",
  hat_tan_boonie: "assets/generated/hat_tan_boonie.png",
  power_speed: "assets/generated/power_speed.png",
  power_rapid: "assets/generated/power_rapid.png",
  power_shield: "assets/generated/power_shield.png",
  medkit: "assets/generated/medkit.png",
  crate_weapon: "assets/generated/crate_weapon.png",
  robot_turret: "assets/generated/robot_turret.png",
  sandbag: "assets/generated/sandbag.png",
  barrel: "assets/generated/barrel.png",
  crater: "assets/generated/crater.png",
  metal_scrap: "assets/generated/metal_scrap.png",
};

// Static map geometry that blocks movement and bullets.
const OBSTACLES = [
  { x: HALF - 252, y: 156, w: 116, h: 24, style: "sandbag" },
  { x: HALF + 136, y: 156, w: 116, h: 24, style: "sandbag" },
  { x: HALF - 52, y: 236, w: 104, h: 26, style: "wall" },
  { x: HALF - 14, y: HEIGHT - 280, w: 28, h: 86, style: "wall" },
  { x: HALF - 232, y: HEIGHT - 206, w: 126, h: 24, style: "sandbag" },
  { x: HALF + 106, y: HEIGHT - 206, w: 126, h: 24, style: "sandbag" },
  { x: HALF - 384, y: 334, w: 44, h: 44, style: "crate" },
  { x: HALF + 340, y: 334, w: 44, h: 44, style: "crate" },
];

const WARZONE_DECALS = [
  { x: 184, y: 148, type: "crater", s: 62, r: 0.35 },
  { x: WIDTH - 188, y: 148, type: "crater", s: 62, r: -0.25 },
  { x: HALF - 290, y: 286, type: "scrap", s: 48, r: 0.12 },
  { x: HALF + 268, y: HEIGHT - 254, type: "scrap", s: 48, r: -0.16 },
  { x: HALF - 124, y: HEIGHT - 144, type: "crater", s: 56, r: 0.18 },
  { x: HALF + 152, y: 356, type: "crater", s: 52, r: -0.22 },
];

// Pickup spawn locations.
const PICKUP_SPAWNS = [
  { id: "speed_0", type: "speed", x: HALF - 300, y: 105 },
  { id: "speed_1", type: "speed", x: HALF + 300, y: HEIGHT - 105 },
  { id: "rapid_0", type: "rapid", x: HALF + 300, y: 105 },
  { id: "rapid_1", type: "rapid", x: HALF - 300, y: HEIGHT - 105 },
  { id: "shield_0", type: "shield", x: HALF, y: 88 },
  { id: "med_0", type: "medkit", x: HALF - 170, y: HALF / 2 },
  { id: "med_1", type: "medkit", x: HALF + 170, y: HALF / 2 + 180 },
  { id: "mini_0", type: "minigun", x: HALF, y: HEIGHT - 88 },
  { id: "crate_0", type: "weapon_crate", x: HALF - 90, y: HEIGHT * 0.5 - 140 },
  { id: "crate_1", type: "weapon_crate", x: HALF + 90, y: HEIGHT * 0.5 + 140 },
];

// Robot turret spawn locations.
const ROBOT_SPAWNS = [
  { id: "bot_0", x: 320, y: 90 },
  { id: "bot_1", x: WIDTH - 320, y: HEIGHT - 90 },
  { id: "bot_2", x: WIDTH - 320, y: 90 },
];

// Live input state (keyboard/mouse/gamepad helpers read this).
const input = {
  keys: new Set(),
  codes: new Set(),
  mouseX: WIDTH * 0.25,
  mouseY: HEIGHT * 0.5,
  mouseDown: false,
};

// Global game state (single source of truth).
const state = {
  mode: "menu",
  humanPlayerCount: 1,
  countdownTimer: 0,
  countdownStep: 0,
  time: 0,
  statusTimer: 0,
  teams: {
    blue: { coins: 0, captures: 0 },
    red: { coins: 0, captures: 0 },
  },
  players: [],
  bullets: [],
  flags: {},
  pickups: [],
  robots: [],
  coinBursts: [],
  sparks: [],
  winner: null,
  winReason: "",
  cameraShake: 0,
  controllerStatusText: "",
  controllerPollTimer: 0,
  assets: { images: {}, loaded: false, failures: [] },
};

// Small math helpers used throughout simulation and rendering.
function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function dist2(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

function normalize(dx, dy) {
  const len = Math.hypot(dx, dy) || 1;
  return { x: dx / len, y: dy / len };
}

function midiToHz(note) {
  return 440 * 2 ** ((note - 69) / 12);
}

function randomRange(min, max) {
  return min + Math.random() * (max - min);
}

function enemyTeam(team) {
  return team === "blue" ? "red" : "blue";
}

function canTeamShootTarget(team, targetX) {
  if (team === "blue") return targetX < HALF;
  if (team === "red") return targetX > HALF;
  return true;
}

function isDead(player) {
  return player.deadTimer > 0;
}

function isInHomeBase(team, x, y) {
  if (y < BASE_TOP || y > BASE_BOTTOM) return false;
  if (team === "blue") return x <= BASE_WIDTH;
  return x >= WIDTH - BASE_WIDTH;
}

function pointInRect(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

function isRenderableImage(resource) {
  if (!resource) return false;
  if (typeof resource.width === "number" && typeof resource.height === "number") {
    return resource.width > 0 && resource.height > 0;
  }
  if (typeof resource.naturalWidth === "number") {
    return resource.naturalWidth > 0;
  }
  return false;
}

function circleRectOverlap(cx, cy, radius, rect) {
  const closestX = clamp(cx, rect.x, rect.x + rect.w);
  const closestY = clamp(cy, rect.y, rect.y + rect.h);
  return dist2(cx, cy, closestX, closestY) < radius * radius;
}

function getControlProfile(index) {
  return CONTROL_PROFILES[index] || CONTROL_PROFILES[0];
}

// Sound system built with Web Audio so the game is self-contained.
class AudioEngine {
  constructor() {
    this.ctx = null;
    this.musicTimer = null;
    this.step = 0;
    this.musicTempo = 132;
  }

  ensureContext() {
    if (!this.ctx) this.ctx = new AudioContext();
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  tone({
    type = "square",
    freq = 440,
    duration = 0.1,
    gain = 0.05,
    slide = null,
    when = 0,
  }) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime + Math.max(0, when);
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slide) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(25, slide), now + duration);
    }

    amp.gain.setValueAtTime(0.001, now);
    amp.gain.exponentialRampToValueAtTime(Math.max(0.001, gain), now + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(amp);
    amp.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  noiseKick() {
    this.tone({ type: "triangle", freq: 78, slide: 35, duration: 0.07, gain: 0.03 });
  }

  noiseSnare() {
    this.tone({ type: "sawtooth", freq: 300, slide: 140, duration: 0.05, gain: 0.02 });
  }

  playGun() {
    this.ensureContext();
    this.tone({ type: "square", freq: 680, slide: 300, duration: 0.08, gain: 0.046 });
  }

  playHit() {
    this.ensureContext();
    this.tone({ type: "sawtooth", freq: 200, slide: 88, duration: 0.11, gain: 0.056 });
  }

  playShieldBreak() {
    this.ensureContext();
    this.tone({ type: "triangle", freq: 990, slide: 240, duration: 0.12, gain: 0.045 });
  }

  playCoin() {
    this.ensureContext();
    this.tone({ type: "triangle", freq: 720, duration: 0.13, gain: 0.05 });
    this.tone({ type: "triangle", freq: 980, duration: 0.16, gain: 0.05 });
  }

  playPickup() {
    this.ensureContext();
    this.tone({ type: "square", freq: 440, duration: 0.09, gain: 0.035 });
    this.tone({ type: "square", freq: 660, duration: 0.1, gain: 0.04 });
  }

  playMedkit() {
    this.ensureContext();
    this.tone({ type: "triangle", freq: 520, duration: 0.12, gain: 0.035 });
    this.tone({ type: "triangle", freq: 680, duration: 0.13, gain: 0.038 });
  }

  playFlagGrab() {
    this.ensureContext();
    this.tone({ type: "square", freq: 410, duration: 0.09, gain: 0.038 });
    this.tone({ type: "square", freq: 560, duration: 0.1, gain: 0.04 });
  }

  playFlagReturn() {
    this.ensureContext();
    this.tone({ type: "triangle", freq: 390, duration: 0.11, gain: 0.04 });
    this.tone({ type: "triangle", freq: 520, duration: 0.11, gain: 0.042 });
    this.tone({ type: "triangle", freq: 780, duration: 0.15, gain: 0.05 });
  }

  playRobot() {
    this.ensureContext();
    this.tone({ type: "square", freq: 240, slide: 160, duration: 0.07, gain: 0.032 });
  }

  startMusic() {
    this.ensureContext();
    if (this.musicTimer) return;

    // Bright, playful loop with bass/chords/counterpoint (inspired by N64-era platformers).
    const lead = [
      76, 79, 83, 88, 86, 83, 79, 81,
      74, 76, 79, 83, 81, 79, 76, 74,
      79, 83, 86, 91, 88, 86, 83, 81,
      76, 79, 83, 86, 84, 81, 79, 76,
    ];
    const counter = [
      64, null, 67, null, 71, null, 69, null,
      62, null, 66, null, 69, null, 67, null,
      67, null, 71, null, 74, null, 72, null,
      64, null, 67, null, 71, null, 69, null,
    ];
    const chords = [
      [64, 67, 71], [64, 67, 71], [65, 69, 72], [65, 69, 72],
      [67, 71, 74], [67, 71, 74], [65, 69, 72], [65, 69, 72],
    ];
    const bass = [
      40, null, 40, null, 43, null, 43, null,
      45, null, 45, null, 43, null, 43, null,
      38, null, 38, null, 41, null, 41, null,
      43, null, 43, null, 41, null, 41, null,
    ];
    const stepMs = (60 / this.musicTempo / 4) * 1000;
    const swingMs = 12;

    this.musicTimer = setInterval(() => {
      if ((state.mode !== "playing" && state.mode !== "countdown") || !this.ctx) return;
      const i = this.step % lead.length;
      const swing = this.step % 2 === 1 ? swingMs / 1000 : 0;
      const chordIndex = Math.floor((this.step % 32) / 4) % chords.length;

      this.tone({
        type: "square",
        freq: midiToHz(lead[i]),
        duration: 0.105,
        gain: 0.027,
        when: swing,
      });
      if (this.step % 8 === 3) {
        this.tone({
          type: "square",
          freq: midiToHz(lead[i] + 12),
          duration: 0.07,
          gain: 0.013,
          when: swing + 0.012,
        });
      }

      const ct = counter[i];
      if (ct) {
        this.tone({
          type: "triangle",
          freq: midiToHz(ct),
          duration: 0.14,
          gain: 0.016,
          when: swing,
        });
      }

      if (this.step % 4 === 0) {
        for (const toneNote of chords[chordIndex]) {
          this.tone({
            type: "triangle",
            freq: midiToHz(toneNote),
            duration: 0.24,
            gain: 0.009,
            when: 0.01,
          });
        }
      }

      const bassNote = bass[i];
      if (bassNote) {
        this.tone({
          type: "sawtooth",
          freq: midiToHz(bassNote),
          duration: 0.19,
          gain: 0.017,
          when: 0.004,
        });
      }

      if (i % 8 === 0 || i % 8 === 4) {
        this.noiseKick();
      }
      if (i % 8 === 2 || i % 8 === 6) {
        this.noiseSnare();
      }

      this.step += 1;
    }, stepMs);
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}

const audio = new AudioEngine();

// Entity factory helpers.
function createPlayer(id, name, team, x, y, controlIndex, role) {
  return {
    id,
    name,
    team,
    controlIndex,
    role,
    x,
    y,
    vx: 0,
    vy: 0,
    radius: 16,
    baseSpeed: 196,
    hp: MAX_HP,
    deadTimer: 0,
    shootCooldown: 0,
    aimAngle: team === "blue" ? 0 : Math.PI,
    carryingFlag: null,
    walkPhase: Math.random() * Math.PI * 2,
    hitFlash: 0,
    isHuman: false,
    aiBias: Math.random() * 2 - 1,
    aiRethinkTimer: randomRange(0.2, 0.9),
    aiWanderAngle: randomRange(0, Math.PI * 2),
    aiStrafeTimer: randomRange(0.2, 1.1),
    aiStrafeDir: Math.random() < 0.5 ? -1 : 1,
    aiFireBias: randomRange(0.52, 0.8),
    aiPlanMode: "push",
    aiPlanTimer: randomRange(1.2, 3.2),
    aiFlankOffset: randomRange(-140, 140),
    aiStuckTimer: 0,
    aiLastX: x,
    aiLastY: y,
    speedBoostTimer: 0,
    rapidBoostTimer: 0,
    weaponTimer: 0,
    weaponType: "pistol",
    minigunTimer: 0,
    shieldShots: 1,
    muzzleTimer: 0,
    recoil: 0,
    hatIndex: controlIndex % PLAYER_HATS.length,
    aiMoveSkill: 0.72,
    aiAimSkill: 0.68,
    aiShootSkill: 0.62,
    respawnX: x,
    respawnY: y,
  };
}

function createFlag(team) {
  const x = TEAM_META[team].baseX;
  return {
    team,
    x,
    y: HEIGHT * 0.5,
    homeX: x,
    homeY: HEIGHT * 0.5,
    carrierId: null,
    droppedTimer: 0,
  };
}

function createPickup(spawn) {
  return {
    id: spawn.id,
    type: spawn.type,
    x: spawn.x,
    y: spawn.y,
    r: 18,
    active: true,
    respawnTimer: 0,
    bob: Math.random() * Math.PI * 2,
    weaponType: spawn.type === "weapon_crate" ? (Math.random() < 0.5 ? "rifle" : "scatter") : null,
  };
}

function createRobot(spawn) {
  return {
    id: spawn.id,
    x: spawn.x,
    y: spawn.y,
    exposed: false,
    popTimer: randomRange(0.7, 1.9),
    shootCooldown: randomRange(0.8, 1.4),
    aimAngle: 0,
    muzzleTimer: 0,
  };
}

function humanText(count) {
  return `${count} human${count === 1 ? "" : "s"}`;
}

function botText(count) {
  return `${count} bot${count === 1 ? "" : "s"}`;
}

function syncHumanSelectors() {
  if (menuHumanCount) menuHumanCount.value = String(state.humanPlayerCount);
  if (resultHumanCount) resultHumanCount.value = String(state.humanPlayerCount);

  const bots = 4 - state.humanPlayerCount;
  if (menuHumanSummary) {
    menuHumanSummary.textContent = `Current setup: ${humanText(state.humanPlayerCount)}, ${botText(bots)}.`;
  }
  if (resultHumanSummary) {
    resultHumanSummary.textContent = `Next round setup: ${humanText(state.humanPlayerCount)}, ${botText(bots)}.`;
  }
  updateControllerStatus();
}

function setHumanPlayerCount(value) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return;
  state.humanPlayerCount = clamp(Math.round(parsed), 1, 4);
  syncHumanSelectors();
}

function getAiSkillProfile(humanCount) {
  // Fewer humans means bots should be less oppressive.
  const t = clamp((humanCount - 1) / 3, 0, 1);
  return {
    move: 0.56 + t * 0.2,
    aim: 0.5 + t * 0.24,
    shoot: 0.46 + t * 0.26,
    reactionMin: 0.35 - t * 0.12,
    reactionMax: 1.05 - t * 0.28,
  };
}

function assignPlayerControlModes() {
  const slotOrder = [0, 2, 1, 3];
  const skill = getAiSkillProfile(state.humanPlayerCount);

  for (const player of state.players) {
    player.isHuman = false;
    player.aiMoveSkill = skill.move;
    player.aiAimSkill = skill.aim;
    player.aiShootSkill = skill.shoot;
    player.aiRethinkTimer = randomRange(skill.reactionMin, skill.reactionMax);
    player.aiStrafeTimer = randomRange(0.4, 1.4);
    player.aiStrafeDir = Math.random() < 0.5 ? -1 : 1;
    player.aiWanderAngle = randomRange(0, Math.PI * 2);
    player.aiFireBias = randomRange(0.42, 0.68) * skill.shoot;
    player.aiPlanMode = "push";
    player.aiPlanTimer = randomRange(1.2, 3.2);
    player.aiFlankOffset = randomRange(-140, 140);
    player.aiStuckTimer = 0;
    player.aiLastX = player.x;
    player.aiLastY = player.y;
    player.hatIndex = player.controlIndex % PLAYER_HATS.length;
  }

  // Spread humans across both teams first so mixed party sizes stay fun.
  for (let i = 0; i < state.humanPlayerCount; i += 1) {
    const slot = slotOrder[i];
    if (typeof slot === "number" && state.players[slot]) {
      state.players[slot].isHuman = true;
    }
  }

  for (let i = 0; i < state.players.length; i += 1) {
    const player = state.players[i];
    player.aiBias = Math.random() * 2 - 1;
    player.aiWanderAngle += player.aiBias * 0.1;
  }
}

// Fresh match reset (called when starting/restarting a game).
function resetState() {
  state.time = 0;
  state.mode = "menu";
  state.statusTimer = 0;
  state.winner = null;
  state.winReason = "";
  state.cameraShake = 0;
  state.teams.blue.coins = 0;
  state.teams.red.coins = 0;
  state.teams.blue.captures = 0;
  state.teams.red.captures = 0;

  state.players = [
    createPlayer("blue_1", "Blue One", "blue", 148, 232, 0, "captain"),
    createPlayer("blue_2", "Blue Two", "blue", 194, 506, 1, "runner"),
    createPlayer("red_1", "Red One", "red", WIDTH - 194, 232, 2, "defender"),
    createPlayer("red_2", "Red Two", "red", WIDTH - 148, 506, 3, "runner"),
  ];
  assignPlayerControlModes();

  state.flags = {
    blue: createFlag("blue"),
    red: createFlag("red"),
  };

  state.bullets = [];
  state.pickups = PICKUP_SPAWNS.map(createPickup);
  state.robots = ROBOT_SPAWNS.map(createRobot);
  state.coinBursts = [];
  state.sparks = [];

  syncHud();
}

// HUD text helper.
function setStatus(message, seconds = 2) {
  roundStatus.textContent = message;
  state.statusTimer = seconds;
}

function syncHud() {
  blueScore.textContent = `Blue: ${state.teams.blue.coins} coins (${state.teams.blue.captures} flags)`;
  redScore.textContent = `Red: ${state.teams.red.coins} coins (${state.teams.red.captures} flags)`;
}

function startMatch() {
  if (menuScreen && !menuScreen.classList.contains("hidden") && menuHumanCount) {
    setHumanPlayerCount(menuHumanCount.value);
  } else if (resultScreen && !resultScreen.classList.contains("hidden") && resultHumanCount) {
    setHumanPlayerCount(resultHumanCount.value);
  }

  resetState();
  state.mode = "countdown";
  state.countdownTimer = START_COUNTDOWN;
  state.countdownStep = 3;
  menuScreen.classList.add("hidden");
  resultScreen.classList.add("hidden");
  setStatus(`Deploying teams. ${humanText(state.humanPlayerCount)}, ${botText(4 - state.humanPlayerCount)}.`, 2.2);
  audio.ensureContext();
  audio.startMusic();
}

function endMatch(winner, reason) {
  state.mode = "gameover";
  state.winner = winner;
  state.winReason = reason;
  audio.stopMusic();

  winnerText.textContent = `${winner.toUpperCase()} TEAM WINS`;
  ratingText.textContent = `Final score: Blue ${state.teams.blue.coins} - Red ${state.teams.red.coins}. ${reason}`;
  resultScreen.classList.remove("hidden");
  roundStatus.textContent = `Winner: ${winner}`;
}

function updateCountdown(dt) {
  state.countdownTimer -= dt;
  state.countdownStep = Math.max(1, Math.ceil(Math.max(0, state.countdownTimer)));

  if (state.countdownTimer <= -0.35) {
    state.mode = "playing";
    setStatus("Go go go!", 1.1);
  }
}

function addTeamCoins(team, amount, x, y) {
  if (!state.teams[team]) return;
  state.teams[team].coins += amount;
  for (let i = 0; i < amount; i += 1) {
    state.coinBursts.push({
      x: x + randomRange(-9, 9),
      y: y + randomRange(-9, 9),
      life: 1,
      maxLife: 1,
      vy: randomRange(-86, -46),
    });
  }
  syncHud();
  audio.playCoin();

  if (state.teams[team].coins >= WIN_COINS && state.mode === "playing") {
    endMatch(team, "Coin cap reached (10)");
  }
}

function respawnPlayer(player) {
  player.x = player.respawnX;
  player.y = player.respawnY;
  player.vx = 0;
  player.vy = 0;
  player.hp = MAX_HP;
  player.deadTimer = 0;
  player.shootCooldown = 0;
  player.carryingFlag = null;
  player.speedBoostTimer = 0;
  player.rapidBoostTimer = 0;
  player.weaponTimer = 0;
  player.weaponType = "pistol";
  player.minigunTimer = 0;
  player.shieldShots = 1;
  player.recoil = 0;
  player.muzzleTimer = 0;
}

function markPlayerDead(victim, killerTeam) {
  victim.deadTimer = RESPAWN_TIME;
  victim.hp = 0;
  victim.vx = 0;
  victim.vy = 0;
  victim.recoil = 0;

  if (victim.carryingFlag) {
    const flag = state.flags[victim.carryingFlag];
    flag.carrierId = null;
    flag.x = victim.x;
    flag.y = victim.y;
    flag.droppedTimer = FLAG_RETURN_TIME;
    victim.carryingFlag = null;
  }

  if (killerTeam === "blue" || killerTeam === "red") {
    addTeamCoins(killerTeam, 1, victim.x, victim.y);
  }
}

function getPlayerById(id) {
  return state.players.find((player) => player.id === id) || null;
}

function keyboardPressed(keys = [], codes = []) {
  return keys.some((key) => input.keys.has(key)) || codes.some((code) => input.codes.has(code));
}

function getConnectedGamepads() {
  const pads = navigator.getGamepads ? Array.from(navigator.getGamepads() || []) : [];
  return pads.filter((pad) => Boolean(pad && pad.connected));
}

function getGamepadSnapshot(slot) {
  const connected = getConnectedGamepads();
  const gp = connected[slot] || null;
  if (!gp) return null;

  const lx = gp.axes[0] || 0;
  const ly = gp.axes[1] || 0;
  const rx = gp.axes[2] || 0;
  const ry = gp.axes[3] || 0;
  const dead = 0.18;

  const moveX = Math.abs(lx) < dead ? 0 : lx;
  const moveY = Math.abs(ly) < dead ? 0 : ly;
  const aimX = Math.abs(rx) < dead ? 0 : rx;
  const aimY = Math.abs(ry) < dead ? 0 : ry;

  const rt = gp.buttons[7] && gp.buttons[7].value > 0.45;
  const lt = gp.buttons[6] && gp.buttons[6].value > 0.45;
  const aBtn = gp.buttons[0] && gp.buttons[0].pressed;

  return {
    connected: gp.connected,
    moveX,
    moveY,
    aimX,
    aimY,
    fire: Boolean(rt || lt || aBtn),
  };
}

function updateControllerStatus() {
  const connected = getConnectedGamepads();
  const count = Math.min(4, connected.length);
  let mapping = "Waiting for gamepads.";
  if (count > 0) {
    const pairs = [];
    for (let i = 0; i < count; i += 1) {
      pairs.push(`C${i + 1}->P${i + 1}`);
    }
    mapping = `Active mapping: ${pairs.join(", ")}.`;
  }

  const text = `Controllers connected: ${count}/4. ${mapping}`;
  if (text === state.controllerStatusText) return;
  state.controllerStatusText = text;
  if (menuControllerStatus) menuControllerStatus.textContent = text;
  if (resultControllerStatus) resultControllerStatus.textContent = text;
}

function getNearestEnemy(player, maxDistanceSq = Infinity) {
  const candidates = state.players.filter(
    (other) => other.team !== player.team && !isDead(other)
  );

  let best = null;
  let bestD2 = maxDistanceSq;
  for (const enemy of candidates) {
    const d2 = dist2(player.x, player.y, enemy.x, enemy.y);
    if (d2 < bestD2) {
      best = enemy;
      bestD2 = d2;
    }
  }
  return best;
}

function getNearestLegalTarget(player, maxDistanceSq = Infinity) {
  const candidates = state.players.filter(
    (other) => (
      other.team !== player.team &&
      !isDead(other) &&
      canTeamShootTarget(player.team, other.x)
    )
  );

  let best = null;
  let bestD2 = maxDistanceSq;
  for (const enemy of candidates) {
    const d2 = dist2(player.x, player.y, enemy.x, enemy.y);
    if (d2 < bestD2) {
      best = enemy;
      bestD2 = d2;
    }
  }
  return best;
}

function getWeaponConfig(player) {
  if (player.minigunTimer > 0) return WEAPON_CONFIGS.minigun;
  if (player.weaponTimer > 0 && WEAPON_CONFIGS[player.weaponType]) return WEAPON_CONFIGS[player.weaponType];
  return WEAPON_CONFIGS.pistol;
}

// Reads keyboard/mouse/gamepad and returns one player's move/fire intent.
function controlIntent(player) {
  const profile = getControlProfile(player.controlIndex);
  const keyboard = profile.keyboard;

  let moveX = 0;
  let moveY = 0;

  if (keyboardPressed(keyboard.left, keyboard.leftCodes || [])) moveX -= 1;
  if (keyboardPressed(keyboard.right, keyboard.rightCodes || [])) moveX += 1;
  if (keyboardPressed(keyboard.up, keyboard.upCodes || [])) moveY -= 1;
  if (keyboardPressed(keyboard.down, keyboard.downCodes || [])) moveY += 1;

  let fire = keyboardPressed(keyboard.shootKeys, keyboard.shootCodes);

  const gp = getGamepadSnapshot(profile.gamepadIndex);
  if (gp && gp.connected) {
    if (Math.abs(gp.moveX) > Math.abs(moveX)) moveX = gp.moveX;
    if (Math.abs(gp.moveY) > Math.abs(moveY)) moveY = gp.moveY;
    fire = fire || gp.fire;
    if (Math.hypot(gp.aimX, gp.aimY) > 0.25) {
      player.aimAngle = Math.atan2(gp.aimY, gp.aimX);
    }
  }

  if (profile.usesMouseAim) {
    player.aimAngle = Math.atan2(input.mouseY - player.y, input.mouseX - player.x);
    fire = fire || input.mouseDown;
  }

  const moveNorm = normalize(moveX, moveY);
  const hasMove = Math.hypot(moveX, moveY) > 0.04;

  return {
    x: hasMove ? moveNorm.x : 0,
    y: hasMove ? moveNorm.y : 0,
    fire,
  };
}

// Simple AI objective selector for bot-controlled players.
function aiObjective(player) {
  const enemy = enemyTeam(player.team);
  const enemyFlag = state.flags[enemy];
  const ownFlag = state.flags[player.team];
  const ownBaseX = TEAM_META[player.team].baseX;

  if (player.carryingFlag) {
    return { x: ownBaseX, y: HEIGHT * 0.5, mode: "return" };
  }

  if (ownFlag.carrierId) {
    const carrier = getPlayerById(ownFlag.carrierId);
    if (carrier) {
      return { x: carrier.x, y: carrier.y, mode: "carrier" };
    }
  }

  if (player.role === "defender") {
    const ownFlagUnderPressure = ownFlag.carrierId !== null || ownFlag.droppedTimer > 0;
    if (ownFlagUnderPressure) {
      return {
        x: ownBaseX + (player.team === "blue" ? 56 : -56),
        y: HEIGHT * 0.5 + player.aiBias * 120,
        mode: "defend",
      };
    }

    const holdX = player.team === "blue" ? HALF - 112 : HALF + 112;
    const holdY = clamp(
      HEIGHT * 0.5 + Math.sin(state.time * 0.9 + player.aiBias * 2.4) * 140,
      94,
      HEIGHT - 94
    );
    return {
      x: holdX,
      y: holdY,
      mode: "hold_mid",
    };
  }

  return {
    x: enemyFlag.x,
    y: enemyFlag.y + player.aiBias * 56,
    mode: "steal",
  };
}

function chooseAiPickupObjective(player) {
  let best = null;
  let bestScore = -Infinity;

  for (const pickup of state.pickups) {
    if (!pickup.active) continue;
    if (pickup.type === "medkit" && player.hp > 62) continue;
    if (pickup.type === "shield" && player.shieldShots > 0) continue;
    if (pickup.type === "speed" && player.speedBoostTimer > 2) continue;
    if (pickup.type === "rapid" && player.rapidBoostTimer > 2) continue;
    if (pickup.type === "minigun" && player.minigunTimer > 1) continue;
    if (pickup.type === "weapon_crate" && player.weaponTimer > 2) continue;

    const distance = Math.hypot(pickup.x - player.x, pickup.y - player.y);
    const value =
      (pickup.type === "minigun" ? 1.35 : 1) *
      (pickup.type === "medkit" && player.hp < 40 ? 1.3 : 1) *
      (pickup.type === "weapon_crate" ? 1.18 : 1);
    const score = value / (distance + 55);
    if (score > bestScore) {
      bestScore = score;
      best = pickup;
    }
  }

  if (!best) return null;
  return {
    x: best.x,
    y: best.y,
    mode: "pickup",
  };
}

// AI movement intent + opportunistic combat step.
function updateAiPlayer(player, dt) {
  player.aiRethinkTimer -= dt;
  if (player.aiRethinkTimer <= 0) {
    const skill = clamp(player.aiMoveSkill, 0.4, 0.95);
    player.aiRethinkTimer = randomRange(0.35 - skill * 0.18, 1.05 - skill * 0.32);
    player.aiWanderAngle = randomRange(0, Math.PI * 2);
    player.aiFireBias = randomRange(0.42, 0.72) * player.aiShootSkill;
  }

  player.aiPlanTimer -= dt;
  if (player.aiPlanTimer <= 0) {
    player.aiPlanTimer = randomRange(1.2, 3.1);
    player.aiFlankOffset = randomRange(-160, 160);

    const roll = Math.random();
    if (player.role === "runner") {
      player.aiPlanMode = roll < 0.62 ? "push" : roll < 0.87 ? "pickup" : "mid";
    } else if (player.role === "defender") {
      player.aiPlanMode = roll < 0.46 ? "hold_mid" : roll < 0.82 ? "pickup" : "push";
    } else {
      player.aiPlanMode = roll < 0.52 ? "push" : roll < 0.78 ? "mid" : "pickup";
    }
  }

  player.aiStrafeTimer -= dt;
  if (player.aiStrafeTimer <= 0) {
    player.aiStrafeTimer = randomRange(0.35, 1.3);
    player.aiStrafeDir = Math.random() < 0.5 ? -1 : 1;
  }

  let objective = aiObjective(player);
  if (player.aiPlanMode === "pickup") {
    const pickupObjective = chooseAiPickupObjective(player);
    if (pickupObjective) objective = pickupObjective;
  } else if (player.aiPlanMode === "mid" && objective.mode === "steal") {
    objective = {
      x: player.team === "blue" ? HALF - 72 : HALF + 72,
      y: clamp(HEIGHT * 0.5 + player.aiFlankOffset * 0.5, 90, HEIGHT - 90),
      mode: "mid",
    };
  }
  const enemy = getNearestEnemy(player, 430 * 430);
  const legalEnemy = getNearestLegalTarget(player, 430 * 430);

  const objectiveWeight = objective.mode === "steal" || objective.mode === "return" ? 1.08 : 0.95;
  let mx = (objective.x - player.x) * objectiveWeight + Math.cos(player.aiWanderAngle) * 42 * player.aiMoveSkill;
  let my = (objective.y - player.y) * objectiveWeight + Math.sin(player.aiWanderAngle) * 42 * player.aiMoveSkill;

  if (enemy) {
    const dx = enemy.x - player.x;
    const dy = enemy.y - player.y;
    const d = Math.hypot(dx, dy) || 1;

    if (legalEnemy) {
      const ldx = legalEnemy.x - player.x;
      const ldy = legalEnemy.y - player.y;
      const ld = Math.hypot(ldx, ldy) || 1;
      if (objective.mode !== "steal" || player.role !== "runner" || d < 160) {
        const strafeX = (-ldy / ld) * 110 * player.aiStrafeDir * player.aiMoveSkill;
        const strafeY = (ldx / ld) * 110 * player.aiStrafeDir * player.aiMoveSkill;
        mx += ldx * (0.2 + 0.16 * player.aiMoveSkill) + strafeX;
        my += ldy * (0.2 + 0.16 * player.aiMoveSkill) + strafeY;
      }

      const aimJitter = randomRange(-0.24, 0.24) * (1.16 - player.aiAimSkill);
      player.aimAngle = Math.atan2(ldy, ldx) + aimJitter;

      const pressure = clamp((430 - ld) / 430, 0, 1);
      const fireChancePerSecond = clamp(player.aiFireBias * (0.42 + pressure * 0.62), 0.13, 0.66);
      if (Math.random() < fireChancePerSecond * dt) {
        attemptShoot(player, legalEnemy);
      }
    } else {
      // No legal shot yet, so reposition to the half-line lane nearest the enemy.
      const laneX = player.team === "blue" ? HALF - 56 : HALF + 56;
      const laneY = clamp(enemy.y + player.aiFlankOffset * 0.22, 90, HEIGHT - 90);
      mx += (laneX - player.x) * (0.88 + player.aiMoveSkill * 0.24);
      my += (laneY - player.y) * (0.78 + player.aiMoveSkill * 0.16);
      player.aimAngle = Math.atan2(dy, dx);
    }
  }

  const moved = Math.hypot(player.x - player.aiLastX, player.y - player.aiLastY);
  if (moved < 1.2) {
    player.aiStuckTimer += dt;
  } else {
    player.aiStuckTimer = Math.max(0, player.aiStuckTimer - dt * 1.8);
  }

  if (player.aiStuckTimer > 0.55) {
    player.aiStuckTimer = 0;
    player.aiWanderAngle = randomRange(0, Math.PI * 2);
    player.aiStrafeDir *= -1;
    mx += Math.cos(player.aiWanderAngle) * 220;
    my += Math.sin(player.aiWanderAngle) * 220;
  }
  player.aiLastX = player.x;
  player.aiLastY = player.y;

  const move = normalize(mx, my);
  if (Math.hypot(mx, my) < 2.2) {
    return { x: 0, y: 0 };
  }
  return { x: move.x, y: move.y };
}

// Applies wall collision while moving a player.
function moveWithWalls(player, dt, intentX, intentY) {
  const speedFactor = player.speedBoostTimer > 0 ? 1.45 : 1;
  const speed = player.baseSpeed * speedFactor;

  player.vx = intentX * speed;
  player.vy = intentY * speed;

  let nextX = player.x + player.vx * dt;
  let nextY = player.y;

  for (const wall of OBSTACLES) {
    if (circleRectOverlap(nextX, nextY, player.radius, wall)) {
      nextX = player.x;
      player.vx = 0;
      break;
    }
  }

  let verticalY = player.y + player.vy * dt;
  for (const wall of OBSTACLES) {
    if (circleRectOverlap(nextX, verticalY, player.radius, wall)) {
      verticalY = player.y;
      player.vy = 0;
      break;
    }
  }

  player.x = clamp(nextX, player.radius + 6, WIDTH - player.radius - 6);
  player.y = clamp(verticalY, player.radius + 6, HEIGHT - player.radius - 6);
}

function resolveWallPenetration(player) {
  for (let pass = 0; pass < 2; pass += 1) {
    for (const wall of OBSTACLES) {
      if (!circleRectOverlap(player.x, player.y, player.radius, wall)) continue;

      const nearestX = clamp(player.x, wall.x, wall.x + wall.w);
      const nearestY = clamp(player.y, wall.y, wall.y + wall.h);
      let dx = player.x - nearestX;
      let dy = player.y - nearestY;
      const d = Math.hypot(dx, dy);

      if (d > 0.001) {
        const overlap = player.radius - d + 0.2;
        if (overlap > 0) {
          player.x += (dx / d) * overlap;
          player.y += (dy / d) * overlap;
        }
        continue;
      }

      const toLeft = Math.abs(player.x - wall.x);
      const toRight = Math.abs(wall.x + wall.w - player.x);
      const toTop = Math.abs(player.y - wall.y);
      const toBottom = Math.abs(wall.y + wall.h - player.y);
      const minAxis = Math.min(toLeft, toRight, toTop, toBottom);

      if (minAxis === toLeft) player.x = wall.x - player.radius - 0.2;
      else if (minAxis === toRight) player.x = wall.x + wall.w + player.radius + 0.2;
      else if (minAxis === toTop) player.y = wall.y - player.radius - 0.2;
      else player.y = wall.y + wall.h + player.radius + 0.2;
    }

    player.x = clamp(player.x, player.radius + 6, WIDTH - player.radius - 6);
    player.y = clamp(player.y, player.radius + 6, HEIGHT - player.radius - 6);
  }
}

function resolvePlayerCollisions() {
  const alive = state.players.filter((player) => !isDead(player));
  if (alive.length < 2) return;

  for (let pass = 0; pass < 2; pass += 1) {
    for (let i = 0; i < alive.length; i += 1) {
      for (let j = i + 1; j < alive.length; j += 1) {
        const a = alive[i];
        const b = alive[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const minDist = a.radius + b.radius + 1.8;
        let d = Math.hypot(dx, dy);

        if (d >= minDist) continue;

        let nx = dx;
        let ny = dy;
        if (d < 0.0001) {
          const angle = randomRange(0, Math.PI * 2);
          nx = Math.cos(angle);
          ny = Math.sin(angle);
          d = 1;
        } else {
          nx /= d;
          ny /= d;
        }

        const overlap = minDist - d;
        const push = overlap * 0.5;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;

        a.x = clamp(a.x, a.radius + 6, WIDTH - a.radius - 6);
        a.y = clamp(a.y, a.radius + 6, HEIGHT - a.radius - 6);
        b.x = clamp(b.x, b.radius + 6, WIDTH - b.radius - 6);
        b.y = clamp(b.y, b.radius + 6, HEIGHT - b.radius - 6);
      }
    }

    for (const player of alive) {
      resolveWallPenetration(player);
    }
  }
}

// Fires current weapon and creates bullets.
function attemptShoot(player, preferredTarget = null) {
  if (state.mode !== "playing" || isDead(player) || player.shootCooldown > 0) return;

  const target = (
    preferredTarget &&
    !isDead(preferredTarget) &&
    preferredTarget.team !== player.team &&
    canTeamShootTarget(player.team, preferredTarget.x)
  )
    ? preferredTarget
    : getNearestLegalTarget(player);

  // Respect the game rule: no legal target in your half means no shot is fired.
  if (!target) return;
  player.aimAngle = Math.atan2(target.y - player.y, target.x - player.x);

  const weapon = getWeaponConfig(player);
  const rapidMultiplier = player.rapidBoostTimer > 0 ? 0.54 : 1;
  player.shootCooldown = weapon.cooldown * rapidMultiplier;

  for (let i = 0; i < weapon.pellets; i += 1) {
    const spread = (Math.random() * 2 - 1) * weapon.spread;
    const angle = player.aimAngle + spread;
    const muzzleX = player.x + Math.cos(angle) * 22;
    const muzzleY = player.y + Math.sin(angle) * 22;

    state.bullets.push({
      x: muzzleX,
      y: muzzleY,
      vx: Math.cos(angle) * weapon.bulletSpeed,
      vy: Math.sin(angle) * weapon.bulletSpeed,
      ownerId: player.id,
      team: player.team,
      life: 1.2,
      damage: weapon.damage,
      color: weapon.tracerColor,
      robot: false,
    });
  }

  player.muzzleTimer = 0.08;
  player.recoil = clamp(player.recoil + weapon.recoil, 0, 0.2);
  state.cameraShake = clamp(state.cameraShake + 0.08, 0, 0.32);
  audio.playGun();
}

// Handles shields, health loss, death, and hit effects.
function applyDamage(target, amount, sourceTeam, sourceId = null) {
  if (isDead(target)) return;

  if (target.shieldShots > 0) {
    target.shieldShots -= 1;
    target.hitFlash = 0.12;
    audio.playShieldBreak();
    state.sparks.push({ x: target.x, y: target.y, life: 0.28, color: "#7af6ff", r: 15 });
    return;
  }

  target.hp = clamp(target.hp - amount, 0, MAX_HP);
  target.hitFlash = 0.18;
  audio.playHit();

  if (target.hp <= 0) {
    markPlayerDead(target, sourceTeam);
  }

  if (sourceId) {
    const attacker = getPlayerById(sourceId);
    if (attacker) attacker.recoil = clamp(attacker.recoil - 0.02, 0, 0.2);
  }
}

// Per-frame character update.
function updatePlayers(dt) {
  for (const player of state.players) {
    player.shootCooldown = Math.max(0, player.shootCooldown - dt);
    player.hitFlash = Math.max(0, player.hitFlash - dt);
    player.muzzleTimer = Math.max(0, player.muzzleTimer - dt);
    player.recoil = Math.max(0, player.recoil - dt * 1.8);

    player.speedBoostTimer = Math.max(0, player.speedBoostTimer - dt);
    player.rapidBoostTimer = Math.max(0, player.rapidBoostTimer - dt);
    player.weaponTimer = Math.max(0, player.weaponTimer - dt);
    player.minigunTimer = Math.max(0, player.minigunTimer - dt);

    if (player.weaponTimer <= 0 && player.minigunTimer <= 0) {
      player.weaponType = "pistol";
    }

    if (isDead(player)) {
      player.deadTimer -= dt;
      if (player.deadTimer <= 0) {
        respawnPlayer(player);
      }
      continue;
    }

    if (player.isHuman) {
      const intent = controlIntent(player);
      moveWithWalls(player, dt, intent.x, intent.y);
      if (intent.fire) attemptShoot(player);
    } else {
      const intent = updateAiPlayer(player, dt);
      moveWithWalls(player, dt, intent.x, intent.y);
    }

    player.walkPhase += dt * (Math.hypot(player.vx, player.vy) > 5 ? 10 : 3.5);
  }

  resolvePlayerCollisions();
}

// Per-frame projectile update.
function updateBullets(dt) {
  for (let i = state.bullets.length - 1; i >= 0; i -= 1) {
    const bullet = state.bullets[i];
    bullet.life -= dt;
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;

    if (
      bullet.life <= 0 ||
      bullet.x < -20 ||
      bullet.y < -20 ||
      bullet.x > WIDTH + 20 ||
      bullet.y > HEIGHT + 20
    ) {
      state.bullets.splice(i, 1);
      continue;
    }

    let blocked = false;
    for (const wall of OBSTACLES) {
      if (pointInRect(bullet.x, bullet.y, wall)) {
        state.sparks.push({ x: bullet.x, y: bullet.y, life: 0.2, color: "#fff5a4", r: 6 });
        state.bullets.splice(i, 1);
        blocked = true;
        break;
      }
    }
    if (blocked) continue;

    for (const target of state.players) {
      if (isDead(target)) continue;
      if (!bullet.robot && bullet.team === target.team) continue;
      if (!bullet.robot && !canTeamShootTarget(bullet.team, target.x)) continue;

      const hitRadius = target.radius + 3;
      if (dist2(bullet.x, bullet.y, target.x, target.y) <= hitRadius * hitRadius) {
        applyDamage(target, bullet.damage, bullet.team, bullet.ownerId);
        state.bullets.splice(i, 1);
        break;
      }
    }
  }
}

function resetFlag(flag) {
  flag.x = flag.homeX;
  flag.y = flag.homeY;
  flag.carrierId = null;
  flag.droppedTimer = 0;
}

// Flag grab/return/capture logic.
function updateFlags(dt) {
  for (const team of ["blue", "red"]) {
    const flag = state.flags[team];
    if (flag.carrierId) {
      const carrier = getPlayerById(flag.carrierId);
      if (!carrier || isDead(carrier)) {
        flag.carrierId = null;
        flag.droppedTimer = FLAG_RETURN_TIME;
      } else {
        flag.x = carrier.x + (carrier.team === "blue" ? 24 : -24);
        flag.y = carrier.y - 20;
      }
    } else if (flag.droppedTimer > 0) {
      flag.droppedTimer = Math.max(0, flag.droppedTimer - dt);
      if (flag.droppedTimer <= 0) {
        resetFlag(flag);
        audio.playFlagReturn();
      }
    }
  }

  for (const player of state.players) {
    if (isDead(player)) continue;
    const enemy = enemyTeam(player.team);
    const enemyFlag = state.flags[enemy];
    const ownFlag = state.flags[player.team];

    if (!player.carryingFlag && enemyFlag.carrierId === null) {
      if (dist2(player.x, player.y, enemyFlag.x, enemyFlag.y) < (player.radius + 18) ** 2) {
        enemyFlag.carrierId = player.id;
        enemyFlag.droppedTimer = 0;
        player.carryingFlag = enemy;
        setStatus(`${player.name} stole ${enemy.toUpperCase()} flag`, 2.2);
        audio.playFlagGrab();
      }
    }

    if (ownFlag.carrierId === null && ownFlag.droppedTimer > 0) {
      if (dist2(player.x, player.y, ownFlag.x, ownFlag.y) < (player.radius + 18) ** 2) {
        resetFlag(ownFlag);
        setStatus(`${player.name} returned their flag`, 2);
        audio.playFlagReturn();
      }
    }

    if (player.carryingFlag && isInHomeBase(player.team, player.x, player.y)) {
      const stolen = state.flags[player.carryingFlag];
      resetFlag(stolen);
      player.carryingFlag = null;
      state.teams[player.team].captures += 1;
      addTeamCoins(player.team, 2, player.x, player.y);
      setStatus(`${player.name} captured a flag!`, 2.5);
      audio.playFlagReturn();
      syncHud();
    }
  }
}

// Applies the effect of a pickup to a player.
function applyPickup(player, pickup) {
  const meta = PICKUP_TYPES[pickup.type];

  if (pickup.type === "speed") {
    player.speedBoostTimer = Math.max(player.speedBoostTimer, meta.duration);
    setStatus(`${player.name} got SPEED boost`, 1.8);
    audio.playPickup();
  } else if (pickup.type === "rapid") {
    player.rapidBoostTimer = Math.max(player.rapidBoostTimer, meta.duration);
    setStatus(`${player.name} got RAPID fire`, 1.8);
    audio.playPickup();
  } else if (pickup.type === "shield") {
    player.shieldShots = 1;
    setStatus(`${player.name} shield restored`, 1.8);
    audio.playPickup();
  } else if (pickup.type === "medkit") {
    player.hp = clamp(player.hp + 45, 0, MAX_HP);
    setStatus(`${player.name} patched up`, 1.8);
    audio.playMedkit();
  } else if (pickup.type === "minigun") {
    player.minigunTimer = Math.max(player.minigunTimer, meta.duration);
    setStatus(`${player.name} grabbed MINIGUN (10s)`, 2.1);
    audio.playPickup();
  } else if (pickup.type === "weapon_crate") {
    const nextWeapon = pickup.weaponType || (Math.random() < 0.5 ? "rifle" : "scatter");
    player.weaponType = nextWeapon;
    player.weaponTimer = Math.max(player.weaponTimer, meta.duration);
    setStatus(`${player.name} picked ${WEAPON_CONFIGS[nextWeapon].name}`, 1.9);
    audio.playPickup();
  }
}

// Respawn and collision handling for pickups.
function updatePickups(dt) {
  for (const pickup of state.pickups) {
    pickup.bob += dt * 2.3;

    if (!pickup.active) {
      pickup.respawnTimer = Math.max(0, pickup.respawnTimer - dt);
      if (pickup.respawnTimer <= 0) {
        pickup.active = true;
        if (pickup.type === "weapon_crate") {
          pickup.weaponType = Math.random() < 0.5 ? "rifle" : "scatter";
        }
      }
      continue;
    }

    for (const player of state.players) {
      if (isDead(player)) continue;
      if (dist2(player.x, player.y, pickup.x, pickup.y) <= (player.radius + pickup.r) ** 2) {
        applyPickup(player, pickup);
        pickup.active = false;
        pickup.respawnTimer = PICKUP_TYPES[pickup.type].respawn;
        break;
      }
    }
  }
}

// Robot turret behavior (pop up, aim, shoot, and miss sometimes).
function updateRobots(dt) {
  for (const robot of state.robots) {
    robot.popTimer -= dt;
    robot.muzzleTimer = Math.max(0, robot.muzzleTimer - dt);

    if (robot.popTimer <= 0) {
      robot.exposed = !robot.exposed;
      robot.popTimer = robot.exposed ? randomRange(2.1, 4.2) : randomRange(1.4, 2.8);
      robot.shootCooldown = randomRange(0.5, 1.2);
    }

    if (!robot.exposed) continue;

    robot.shootCooldown -= dt;
    if (robot.shootCooldown > 0) continue;

    const targets = state.players.filter((player) => !isDead(player));
    if (targets.length === 0) continue;

    const nearest = targets
      .slice()
      .sort((a, b) => dist2(a.x, a.y, robot.x, robot.y) - dist2(b.x, b.y, robot.x, robot.y))[0];

    if (!nearest) continue;

    const angle = Math.atan2(nearest.y - robot.y, nearest.x - robot.x);
    robot.aimAngle = angle;

    if (Math.random() < 0.25) {
      robot.shootCooldown = randomRange(0.7, 1.8);
      continue;
    }

    const spread = randomRange(-0.24, 0.24);
    const finalAngle = angle + spread;

    state.bullets.push({
      x: robot.x + Math.cos(finalAngle) * 18,
      y: robot.y + Math.sin(finalAngle) * 18,
      vx: Math.cos(finalAngle) * 520,
      vy: Math.sin(finalAngle) * 520,
      ownerId: robot.id,
      team: "robot",
      life: 1.1,
      damage: 20,
      color: "#ffcc88",
      robot: true,
    });

    robot.muzzleTimer = 0.08;
    robot.shootCooldown = randomRange(0.7, 1.7);
    audio.playRobot();
  }
}

// Visual particle lifetimes.
function updateParticles(dt) {
  for (let i = state.coinBursts.length - 1; i >= 0; i -= 1) {
    const coin = state.coinBursts[i];
    coin.life -= dt;
    coin.y += coin.vy * dt;
    coin.vy += 45 * dt;
    if (coin.life <= 0) state.coinBursts.splice(i, 1);
  }

  for (let i = state.sparks.length - 1; i >= 0; i -= 1) {
    state.sparks[i].life -= dt;
    if (state.sparks[i].life <= 0) state.sparks.splice(i, 1);
  }
}

// Main simulation step for active gameplay.
function updateGame(dt) {
  if (state.mode === "countdown") {
    state.time += dt;
    updateCountdown(dt);
    return;
  }
  if (state.mode !== "playing") return;

  state.time += dt;
  state.cameraShake = Math.max(0, state.cameraShake - dt * 1.8);

  updatePlayers(dt);
  updateBullets(dt);
  updateFlags(dt);
  updatePickups(dt);
  updateRobots(dt);
  updateParticles(dt);

  if (state.statusTimer > 0) {
    state.statusTimer = Math.max(0, state.statusTimer - dt);
  } else {
    roundStatus.textContent = `Blue ${state.teams.blue.coins} - Red ${state.teams.red.coins}`;
  }
}

// Rendering helpers begin here.
function drawField() {
  const tile = state.assets.images.field_tile;
  if (isRenderableImage(tile)) {
    const pattern = ctx.createPattern(tile, "repeat");
    ctx.fillStyle = pattern || "#31503f";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  } else {
    ctx.fillStyle = "#31503f";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }

  const haze = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
  haze.addColorStop(0, "rgba(120,94,58,0.19)");
  haze.addColorStop(0.45, "rgba(28,46,28,0.1)");
  haze.addColorStop(1, "rgba(22,20,16,0.32)");
  ctx.fillStyle = haze;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Broken center trench lane.
  const trench = ctx.createLinearGradient(HALF - 24, 0, HALF + 24, 0);
  trench.addColorStop(0, "rgba(20,26,21,0.15)");
  trench.addColorStop(0.5, "rgba(12,15,12,0.38)");
  trench.addColorStop(1, "rgba(20,26,21,0.15)");
  ctx.fillStyle = trench;
  ctx.fillRect(HALF - 24, 0, 48, HEIGHT);

  ctx.strokeStyle = "rgba(226, 236, 210, 0.9)";
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, WIDTH - 20, HEIGHT - 20);

  ctx.setLineDash([11, 11]);
  ctx.strokeStyle = "rgba(212, 235, 206, 0.72)";
  ctx.beginPath();
  ctx.moveTo(HALF, 12);
  ctx.lineTo(HALF, HEIGHT - 12);
  ctx.stroke();
  ctx.setLineDash([]);

  // Warzone decals.
  for (const decal of WARZONE_DECALS) {
    const sprite = decal.type === "scrap" ? state.assets.images.metal_scrap : state.assets.images.crater;
    ctx.save();
    ctx.translate(decal.x, decal.y);
    ctx.rotate(decal.r);
    if (isRenderableImage(sprite)) {
      ctx.drawImage(sprite, -decal.s / 2, -decal.s / 2, decal.s, decal.s);
    } else {
      ctx.fillStyle = decal.type === "scrap" ? "rgba(56,64,66,0.45)" : "rgba(42,35,24,0.4)";
      ctx.beginPath();
      ctx.ellipse(0, 0, decal.s * 0.45, decal.s * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Home areas stay clear and readable.
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, BASE_TOP, BASE_WIDTH, BASE_BOTTOM - BASE_TOP);
  ctx.rect(WIDTH - BASE_WIDTH, BASE_TOP, BASE_WIDTH, BASE_BOTTOM - BASE_TOP);
  ctx.clip();
  const leftBase = ctx.createLinearGradient(0, BASE_TOP, BASE_WIDTH, BASE_TOP);
  leftBase.addColorStop(0, "rgba(67, 154, 255, 0.19)");
  leftBase.addColorStop(1, "rgba(67, 154, 255, 0.07)");
  ctx.fillStyle = leftBase;
  ctx.fillRect(0, BASE_TOP, BASE_WIDTH, BASE_BOTTOM - BASE_TOP);

  const rightBase = ctx.createLinearGradient(WIDTH - BASE_WIDTH, BASE_TOP, WIDTH, BASE_TOP);
  rightBase.addColorStop(0, "rgba(255, 101, 117, 0.07)");
  rightBase.addColorStop(1, "rgba(255, 101, 117, 0.2)");
  ctx.fillStyle = rightBase;
  ctx.fillRect(WIDTH - BASE_WIDTH, BASE_TOP, BASE_WIDTH, BASE_BOTTOM - BASE_TOP);
  ctx.restore();

  ctx.strokeStyle = "rgba(171, 210, 233, 0.72)";
  ctx.lineWidth = 2.3;
  ctx.strokeRect(0, BASE_TOP, BASE_WIDTH, BASE_BOTTOM - BASE_TOP);
  ctx.strokeStyle = "rgba(241, 176, 185, 0.72)";
  ctx.strokeRect(WIDTH - BASE_WIDTH, BASE_TOP, BASE_WIDTH, BASE_BOTTOM - BASE_TOP);

  ctx.font = "bold 24px Trebuchet MS";
  ctx.fillStyle = "rgba(235,246,226,0.92)";
  ctx.fillText("BLUE HALF", 56, 56);
  ctx.fillText("RED HALF", WIDTH - 174, 56);

  ctx.font = "bold 16px Trebuchet MS";
  ctx.fillStyle = "rgba(188, 223, 255, 0.88)";
  ctx.fillText("BLUE BASE", 34, BASE_TOP - 12);
  ctx.fillStyle = "rgba(255, 195, 201, 0.9)";
  ctx.fillText("RED BASE", WIDTH - 146, BASE_TOP - 12);

  ctx.fillStyle = "rgba(255,255,255,0.08)";
  for (let i = 0; i < 6; i += 1) {
    const x = 100 + i * 220;
    const y = 80 + (i % 2) * 260;
    ctx.fillRect(x, y, 3, 40);
  }
}

function drawObstacles() {
  for (const wall of OBSTACLES) {
    if (wall.style === "wall") {
      ctx.fillStyle = "rgba(58, 54, 44, 0.94)";
      ctx.fillRect(wall.x, wall.y, wall.w, wall.h);
      ctx.strokeStyle = "rgba(223, 211, 170, 0.33)";
      ctx.lineWidth = 2;
      ctx.strokeRect(wall.x, wall.y, wall.w, wall.h);
    } else if (wall.style === "crate") {
      ctx.fillStyle = "rgba(117, 97, 56, 0.9)";
      ctx.fillRect(wall.x, wall.y, wall.w, wall.h);
      ctx.strokeStyle = "rgba(63, 43, 21, 0.75)";
      ctx.lineWidth = 3;
      ctx.strokeRect(wall.x + 1.5, wall.y + 1.5, wall.w - 3, wall.h - 3);
      ctx.beginPath();
      ctx.moveTo(wall.x + 6, wall.y + 6);
      ctx.lineTo(wall.x + wall.w - 6, wall.y + wall.h - 6);
      ctx.moveTo(wall.x + wall.w - 6, wall.y + 6);
      ctx.lineTo(wall.x + 6, wall.y + wall.h - 6);
      ctx.stroke();
    } else if (wall.style === "barrel") {
      ctx.fillStyle = "rgba(108, 78, 49, 0.9)";
      ctx.fillRect(wall.x, wall.y, wall.w, wall.h);
      ctx.strokeStyle = "rgba(28, 24, 20, 0.8)";
      ctx.strokeRect(wall.x + 2, wall.y + 2, wall.w - 4, wall.h - 4);
    } else {
      ctx.fillStyle = "rgba(137, 125, 92, 0.9)";
      ctx.fillRect(wall.x, wall.y, wall.w, wall.h);
      ctx.strokeStyle = "rgba(230, 212, 160, 0.42)";
      ctx.lineWidth = 2;
      ctx.strokeRect(wall.x, wall.y, wall.w, wall.h);
    }
  }

  // Light dust haze over central combat lane.
  const dust = ctx.createLinearGradient(HALF - 160, 0, HALF + 160, HEIGHT);
  dust.addColorStop(0, "rgba(175, 160, 117, 0.04)");
  dust.addColorStop(0.5, "rgba(108, 91, 55, 0.07)");
  dust.addColorStop(1, "rgba(175, 160, 117, 0.04)");
  ctx.fillStyle = dust;
  ctx.fillRect(HALF - 160, 0, 320, HEIGHT);
}

function drawBrandBanner() {
  const boxW = 520;
  const boxH = 68;
  const x = HALF - boxW / 2;
  const y = 14;
  const panel = ctx.createLinearGradient(x, y, x, y + boxH);
  panel.addColorStop(0, "rgba(247, 249, 233, 0.93)");
  panel.addColorStop(1, "rgba(224, 236, 206, 0.84)");
  ctx.fillStyle = panel;
  ctx.fillRect(x, y, boxW, boxH);
  ctx.strokeStyle = "rgba(49, 63, 51, 0.56)";
  ctx.strokeRect(x, y, boxW, boxH);

  ctx.fillStyle = "#243323";
  ctx.font = "bold 26px Trebuchet MS";
  ctx.fillText("6-7 Brain Rot CTF,", x + 16, y + 30);
  ctx.font = "bold 17px Trebuchet MS";
  ctx.fillStyle = "#375336";
  ctx.fillText("by BSA Troop 7369", x + 16, y + 54);
}

function drawCountdownOverlay() {
  if (state.mode !== "countdown") return;
  const value = state.countdownTimer <= 0 ? "GO!" : String(state.countdownStep);
  const pulse = 1 + Math.sin(state.time * 22) * 0.06;
  ctx.save();
  ctx.translate(HALF, HEIGHT * 0.5);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = "rgba(8, 15, 12, 0.52)";
  ctx.fillRect(-120, -66, 240, 132);
  ctx.strokeStyle = "rgba(230, 240, 200, 0.8)";
  ctx.lineWidth = 3;
  ctx.strokeRect(-120, -66, 240, 132);
  ctx.font = "bold 76px Trebuchet MS";
  ctx.fillStyle = "rgba(255, 230, 150, 0.98)";
  ctx.fillText(value, value === "GO!" ? -86 : -24, 27);
  ctx.restore();
}

function drawFlag(flag) {
  ctx.strokeStyle = "#f7f7f7";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(flag.x - 6, flag.y + 18);
  ctx.lineTo(flag.x - 6, flag.y - 18);
  ctx.stroke();
  ctx.fillStyle = TEAM_META[flag.team].color;
  ctx.beginPath();
  ctx.moveTo(flag.x - 6, flag.y - 15);
  ctx.lineTo(flag.x + 20, flag.y - 7);
  ctx.lineTo(flag.x - 6, flag.y + 2);
  ctx.closePath();
  ctx.fill();

  if (flag.droppedTimer > 0) {
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.font = "bold 13px Trebuchet MS";
    ctx.fillText(`${flag.droppedTimer.toFixed(1)}s`, flag.x - 16, flag.y - 30);
  }
}

function drawPickups() {
  for (const pickup of state.pickups) {
    if (!pickup.active) continue;
    const bobY = Math.sin(pickup.bob) * 4;
    const y = pickup.y + bobY;
    ctx.fillStyle = PICKUP_TYPES[pickup.type].color;
    ctx.beginPath();
    ctx.arc(pickup.x, y, pickup.r - 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.font = "bold 11px monospace";
    let tag = pickup.type.slice(0, 3).toUpperCase();
    if (pickup.type === "weapon_crate") tag = "WEA";
    if (pickup.type === "minigun") tag = "MIN";
    if (pickup.type === "medkit") tag = "MED";
    ctx.fillText(tag, pickup.x - 11, y + 4);
  }
}

function drawRobot(robot) {
  const baseR = 18;

  ctx.save();
  ctx.translate(robot.x, robot.y);

  ctx.fillStyle = "rgba(45,45,45,0.85)";
  ctx.beginPath();
  ctx.arc(0, 0, baseR + 3, 0, Math.PI * 2);
  ctx.fill();

  if (robot.exposed) {
    ctx.fillStyle = "#8f8f8f";
    ctx.beginPath();
    ctx.arc(0, 0, baseR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#333";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(robot.aimAngle) * 22, Math.sin(robot.aimAngle) * 22);
    ctx.stroke();

    if (robot.muzzleTimer > 0) {
      const flash = state.assets.images.muzzle_flash;
      const fx = Math.cos(robot.aimAngle) * 20;
      const fy = Math.sin(robot.aimAngle) * 20;
      if (isRenderableImage(flash)) {
        ctx.drawImage(flash, fx - 8, fy - 8, 16, 16);
      } else {
        ctx.fillStyle = "#ffec9a";
        ctx.beginPath();
        ctx.arc(fx, fy, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    ctx.fillStyle = "rgba(120,120,120,0.55)";
    ctx.beginPath();
    ctx.arc(0, 0, baseR - 6, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function resolveFaceAsset(player) {
  const expression = isDead(player)
    ? "dead"
    : player.carryingFlag
      ? "flag"
      : "neutral";
  return state.assets.images[`face_${player.team}_${expression}`] || null;
}

function resolveHatAsset(player) {
  const hat = PLAYER_HATS[player.hatIndex] || PLAYER_HATS[0];
  return state.assets.images[hat.asset] || null;
}

function drawHat(player, dead) {
  const hatMeta = PLAYER_HATS[player.hatIndex] || PLAYER_HATS[0];
  const hatSprite = resolveHatAsset(player);

  ctx.save();
  ctx.translate(0, -34);
  ctx.rotate(dead ? -0.12 : Math.sin(player.walkPhase * 0.5) * 0.03);

  if (isRenderableImage(hatSprite)) {
    ctx.drawImage(hatSprite, -15, -8, 30, 16);
  } else {
    // Simple fallback hat silhouettes by player slot.
    ctx.fillStyle = hatMeta.color;
    if (player.hatIndex === 0) {
      ctx.fillRect(-12, -6, 24, 9);
      ctx.fillRect(-7, -11, 14, 6);
    } else if (player.hatIndex === 1) {
      ctx.beginPath();
      ctx.arc(0, -2, 12, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
    } else if (player.hatIndex === 2) {
      ctx.beginPath();
      ctx.ellipse(0, -4, 12, 6, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-6, -4, 12, 3);
    } else {
      ctx.beginPath();
      ctx.ellipse(0, -1, 13, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-7, -7, 14, 5);
    }
  }

  ctx.restore();
}

function drawHealthBar(player) {
  const w = 38;
  const h = 5;
  const ratio = clamp(player.hp / MAX_HP, 0, 1);

  ctx.fillStyle = "rgba(12,20,28,0.78)";
  ctx.fillRect(player.x - w / 2, player.y - 35, w, h);

  ctx.fillStyle = player.team === "blue" ? "#67bdff" : "#ff8192";
  ctx.fillRect(player.x - w / 2 + 1, player.y - 34, (w - 2) * ratio, h - 2);

  if (player.shieldShots > 0) {
    ctx.strokeStyle = "rgba(122, 246, 255, 0.85)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(player.x + 23, player.y - 31, 4, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawGun(player) {
  const weapon = getWeaponConfig(player);
  let sprite = state.assets.images.gun_pistol;
  if (weapon === WEAPON_CONFIGS.rifle || weapon === WEAPON_CONFIGS.scatter) {
    sprite = state.assets.images.gun_rifle;
  }
  if (weapon === WEAPON_CONFIGS.minigun) {
    sprite = state.assets.images.gun_minigun;
  }

  const handX = player.x + Math.cos(player.aimAngle) * 12;
  const handY = player.y + Math.sin(player.aimAngle) * 12;

  ctx.save();
  ctx.translate(handX, handY);
  ctx.rotate(player.aimAngle + player.recoil * 0.5);

  if (isRenderableImage(sprite)) {
    ctx.drawImage(sprite, -4, -6, 22, 12);
  } else {
    ctx.fillStyle = "#3d3531";
    ctx.fillRect(-2, -4, 16, 8);
  }

  if (player.muzzleTimer > 0) {
    const flash = state.assets.images.muzzle_flash;
    if (isRenderableImage(flash)) {
      ctx.drawImage(flash, 14, -7, 14, 14);
    } else {
      ctx.fillStyle = "#ffe18a";
      ctx.beginPath();
      ctx.arc(18, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawPlayer(player) {
  const dead = isDead(player);
  const speedRatio = Math.min(1, Math.hypot(player.vx, player.vy) / 220);
  const stride = Math.sin(player.walkPhase) * 10 * speedRatio;
  const bob = Math.sin(player.walkPhase * 2) * 1.8 * speedRatio;
  const tilt = dead ? Math.PI / 2.1 : Math.sin(player.walkPhase) * 0.06 * speedRatio;

  ctx.save();
  ctx.translate(player.x, player.y + bob);
  ctx.rotate(tilt);

  const aura = player.hitFlash > 0
    ? "rgba(255,247,147,0.35)"
    : player.team === "blue"
      ? "rgba(64, 156, 255, 0.28)"
      : "rgba(255, 95, 120, 0.28)";

  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = player.team === "blue" ? "#428dff" : "#ff4f67";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";

  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.lineTo(0, 22);
  ctx.moveTo(0, 3);
  ctx.lineTo(-16, 5 + stride * 0.38);
  ctx.moveTo(0, 3);
  ctx.lineTo(16, 5 - stride * 0.38);
  ctx.moveTo(0, 22);
  ctx.lineTo(-13, 39 - stride * 0.5);
  ctx.moveTo(0, 22);
  ctx.lineTo(13, 39 + stride * 0.5);
  ctx.stroke();

  ctx.fillStyle = TEAM_META[player.team].body;
  ctx.beginPath();
  ctx.arc(0, -23, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#11263a";
  ctx.lineWidth = 2;
  ctx.stroke();

  drawHat(player, dead);

  const face = resolveFaceAsset(player);
  if (isRenderableImage(face)) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, -23, 13, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(face, -13, -36, 26, 26);
    ctx.restore();
  } else {
    ctx.fillStyle = "#12263f";
    ctx.beginPath();
    ctx.arc(-5, -24, 2, 0, Math.PI * 2);
    ctx.arc(5, -24, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  if (player.carryingFlag) {
    ctx.fillStyle = "#ffe56b";
    ctx.beginPath();
    ctx.arc(0, -44, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  drawGun(player);
  drawHealthBar(player);
}

function drawBullets() {
  for (const bullet of state.bullets) {
    ctx.fillStyle = bullet.color || "#f5f6ff";
    ctx.beginPath();
    ctx.arc(bullet.x, bullet.y, bullet.robot ? 3.6 : 3.1, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawParticles() {
  const coinImage = state.assets.images.coin_67;

  for (const coin of state.coinBursts) {
    const alpha = clamp(coin.life / coin.maxLife, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    if (isRenderableImage(coinImage)) {
      ctx.drawImage(coinImage, coin.x - 11, coin.y - 11, 22, 22);
    } else {
      ctx.fillStyle = "#ffd84f";
      ctx.beginPath();
      ctx.arc(coin.x, coin.y, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#5c3d05";
      ctx.font = "bold 9px monospace";
      ctx.fillText("6-7", coin.x - 7, coin.y + 3);
    }
    ctx.restore();
  }

  for (const spark of state.sparks) {
    const a = clamp(spark.life / 0.28, 0, 1);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = spark.color;
    ctx.beginPath();
    ctx.arc(spark.x, spark.y, spark.r * a, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawWeaponHint() {
  ctx.fillStyle = "rgba(8, 18, 28, 0.66)";
  ctx.fillRect(HALF - 252, HEIGHT - 54, 504, 36);
  ctx.fillStyle = "#f0f7ff";
  ctx.font = "bold 17px Trebuchet MS";
  ctx.fillText("Manual fire, auto-aim nearest enemy, legal shots only in your half", HALF - 245, HEIGHT - 31);
}

// Main render pass for one frame.
function draw() {
  ctx.save();
  if (state.mode === "playing" && state.cameraShake > 0) {
    const mag = state.cameraShake * 7;
    ctx.translate((Math.random() * 2 - 1) * mag, (Math.random() * 2 - 1) * mag);
  }

  drawField();
  drawObstacles();
  drawBrandBanner();
  drawPickups();
  drawFlag(state.flags.blue);
  drawFlag(state.flags.red);

  for (const robot of state.robots) drawRobot(robot);
  for (const player of state.players) drawPlayer(player);

  drawBullets();
  drawParticles();
  drawWeaponHint();
  drawCountdownOverlay();

  ctx.restore();
}

// Runs one deterministic frame: update then draw.
function tick(dt) {
  updateGame(dt);
  draw();
}

// Text snapshot used by automated tests and debugging.
function renderGameToText() {
  const payload = {
    coordinate_system: "origin=(0,0) top-left, +x right, +y down",
    title: GAME_TITLE,
    mode: state.mode,
    human_players: state.humanPlayerCount,
    countdown_seconds: Number(Math.max(0, state.countdownTimer).toFixed(2)),
    time_seconds: Number(state.time.toFixed(2)),
    win_target_coins: WIN_COINS,
    teams: {
      blue: { ...state.teams.blue },
      red: { ...state.teams.red },
    },
    players: state.players.map((p) => ({
      id: p.id,
      team: p.team,
      control: getControlProfile(p.controlIndex).label,
      controlled_by: p.isHuman ? "human" : "ai",
      hat: (PLAYER_HATS[p.hatIndex] || PLAYER_HATS[0]).name,
      x: Number(p.x.toFixed(1)),
      y: Number(p.y.toFixed(1)),
      vx: Number(p.vx.toFixed(1)),
      vy: Number(p.vy.toFixed(1)),
      hp: Number(p.hp.toFixed(1)),
      alive: !isDead(p),
      respawn_seconds: Number(Math.max(0, p.deadTimer).toFixed(2)),
      shield: p.shieldShots,
      weapon: getWeaponConfig(p).name,
      carrying_enemy_flag: p.carryingFlag,
      shoot_cooldown: Number(p.shootCooldown.toFixed(2)),
      speed_boost: Number(p.speedBoostTimer.toFixed(2)),
      rapid_boost: Number(p.rapidBoostTimer.toFixed(2)),
      minigun_timer: Number(p.minigunTimer.toFixed(2)),
      can_damage_if_target_in: p.team === "blue" ? "left-half" : "right-half",
      expression: isDead(p) ? "dead" : p.carryingFlag ? "flag" : "neutral",
    })),
    flags: {
      blue: {
        x: Number(state.flags.blue.x.toFixed(1)),
        y: Number(state.flags.blue.y.toFixed(1)),
        carrier: state.flags.blue.carrierId,
        dropped_timer: Number(state.flags.blue.droppedTimer.toFixed(2)),
      },
      red: {
        x: Number(state.flags.red.x.toFixed(1)),
        y: Number(state.flags.red.y.toFixed(1)),
        carrier: state.flags.red.carrierId,
        dropped_timer: Number(state.flags.red.droppedTimer.toFixed(2)),
      },
    },
    pickups: state.pickups
      .filter((pickup) => pickup.active)
      .map((pickup) => ({
        id: pickup.id,
        type: pickup.type,
        x: Number(pickup.x.toFixed(1)),
        y: Number(pickup.y.toFixed(1)),
        weapon_type: pickup.weaponType,
      })),
    robots: state.robots.map((robot) => ({
      id: robot.id,
      x: Number(robot.x.toFixed(1)),
      y: Number(robot.y.toFixed(1)),
      exposed: robot.exposed,
      shoot_cooldown: Number(robot.shootCooldown.toFixed(2)),
    })),
    obstacles: OBSTACLES.map((wall) => ({
      x: wall.x,
      y: wall.y,
      w: wall.w,
      h: wall.h,
      style: wall.style,
    })),
    bullets: state.bullets.map((b) => ({
      x: Number(b.x.toFixed(1)),
      y: Number(b.y.toFixed(1)),
      team: b.team,
      owner: b.ownerId,
      life: Number(b.life.toFixed(2)),
    })),
    winner: state.winner,
    win_reason: state.winReason,
  };

  return JSON.stringify(payload);
}

window.render_game_to_text = renderGameToText;
// Deterministic time hook so automation can step the simulation.
window.advanceTime = (ms) => {
  const steps = Math.max(1, Math.round(ms / (1000 / 60)));
  for (let i = 0; i < steps; i += 1) {
    tick(FIXED_DT);
  }
};

function probeWeaponDamage(weaponType) {
  const shooter = getPlayerById("blue_1");
  const target = getPlayerById("red_1");
  if (!shooter || !target) return 0;

  shooter.x = HALF - 190;
  shooter.y = HEIGHT * 0.5;
  target.x = HALF - 136;
  target.y = HEIGHT * 0.5;
  shooter.deadTimer = 0;
  target.deadTimer = 0;
  shooter.hp = MAX_HP;
  target.hp = MAX_HP;
  shooter.shootCooldown = 0;
  shooter.carryingFlag = null;
  target.carryingFlag = null;
  shooter.weaponType = weaponType;
  shooter.weaponTimer = weaponType === "pistol" ? 0 : 99;
  shooter.minigunTimer = weaponType === "minigun" ? 99 : 0;
  shooter.aimAngle = 0;
  target.shieldShots = 0;

  state.bullets = [];
  const before = target.hp;
  attemptShoot(shooter);
  for (let i = 0; i < 30; i += 1) {
    updateBullets(FIXED_DT);
  }
  return before - target.hp;
}

function probeBotIllegalShotAttempts() {
  const prevMode = state.mode;
  const prevHumanCount = state.humanPlayerCount;

  resetState();
  state.mode = "playing";
  setHumanPlayerCount(1);
  for (const player of state.players) {
    player.isHuman = false;
    player.deadTimer = 0;
    player.hp = MAX_HP;
    player.shootCooldown = 0;
    player.shieldShots = 0;
    player.weaponType = "pistol";
    player.weaponTimer = 0;
    player.minigunTimer = 0;
    player.baseSpeed = 0;
  }

  // Place teams so every enemy is in the opponent half (all shots should be illegal).
  state.players[0].x = HALF - 240; state.players[0].y = HEIGHT * 0.42;
  state.players[1].x = HALF - 170; state.players[1].y = HEIGHT * 0.58;
  state.players[2].x = HALF + 170; state.players[2].y = HEIGHT * 0.42;
  state.players[3].x = HALF + 240; state.players[3].y = HEIGHT * 0.58;

  state.bullets = [];
  let createdShots = 0;
  for (let i = 0; i < 240; i += 1) {
    const before = state.bullets.length;
    updatePlayers(FIXED_DT);
    const after = state.bullets.length;
    if (after > before) createdShots += after - before;
    updateBullets(FIXED_DT);
  }

  resetState();
  setHumanPlayerCount(prevHumanCount);
  state.mode = prevMode;
  return createdShots;
}

function probeBotEngagementQuality() {
  const prevMode = state.mode;
  const prevHumanCount = state.humanPlayerCount;

  resetState();
  setHumanPlayerCount(1);
  state.mode = "playing";
  state.robots = [];
  state.pickups = [];
  state.bullets = [];

  for (const player of state.players) {
    player.isHuman = false;
    player.deadTimer = 0;
    player.hp = MAX_HP;
    player.shieldShots = 0;
    player.shootCooldown = 0;
  }

  const distances = new Map(state.players.map((p) => [p.id, 0]));
  const crossed = new Set();
  let shots = 0;

  for (let i = 0; i < 960; i += 1) {
    const before = new Map(state.players.map((p) => [p.id, { x: p.x, y: p.y }]));
    const beforeBullets = state.bullets.length;

    updatePlayers(FIXED_DT);
    updateBullets(FIXED_DT);
    updateFlags(FIXED_DT);

    const afterBullets = state.bullets.length;
    if (afterBullets > beforeBullets) shots += afterBullets - beforeBullets;

    for (const player of state.players) {
      const prev = before.get(player.id);
      if (!prev) continue;
      const d = Math.hypot(player.x - prev.x, player.y - prev.y);
      distances.set(player.id, (distances.get(player.id) || 0) + d);

      if (player.team === "blue" && player.x > HALF + 30) crossed.add(player.id);
      if (player.team === "red" && player.x < HALF - 30) crossed.add(player.id);
    }
  }

  const movingBots = [...distances.values()].filter((d) => d > 260).length;
  const totalDistance = [...distances.values()].reduce((sum, d) => sum + d, 0);
  const offensiveCrossings = crossed.size;

  resetState();
  setHumanPlayerCount(prevHumanCount);
  state.mode = prevMode;

  return {
    movingBots,
    totalDistance,
    offensiveCrossings,
    shotsCreated: shots,
  };
}

window.__gameTestHooks = {
  forceEnd(team = "blue", reason = "Forced test finish") {
    endMatch(team === "red" ? "red" : "blue", reason);
  },
  setHumanCount(count) {
    setHumanPlayerCount(count);
  },
  probePowerWeaponDamage() {
    const prevMode = state.mode;
    state.mode = "playing";
    const report = {
      pistolDamage: probeWeaponDamage("pistol"),
      rifleDamage: probeWeaponDamage("rifle"),
      scatterDamage: probeWeaponDamage("scatter"),
      minigunDamage: probeWeaponDamage("minigun"),
    };
    state.mode = prevMode;
    return report;
  },
  probeBotIllegalShotAttempts() {
    return probeBotIllegalShotAttempts();
  },
  probeBotEngagementQuality() {
    return probeBotEngagementQuality();
  },
};

// Loads generated images and removes near-white backgrounds where useful.
async function loadAssets() {
  const chromaKeys = new Set([
    "flag_blue",
    "flag_red",
    "coin_67",
    "logo",
    "gun_pistol",
    "gun_rifle",
    "gun_minigun",
    "muzzle_flash",
    "hat_blue_cap",
    "hat_green_helmet",
    "hat_black_beret",
    "hat_tan_boonie",
    "power_speed",
    "power_rapid",
    "power_shield",
    "medkit",
    "crate_weapon",
    "robot_turret",
    "sandbag",
    "barrel",
    "crater",
    "metal_scrap",
  ]);

  function removeNearWhiteBackground(image, threshold = 245) {
    const offscreen = document.createElement("canvas");
    offscreen.width = image.naturalWidth || image.width;
    offscreen.height = image.naturalHeight || image.height;
    const offCtx = offscreen.getContext("2d");
    if (!offCtx) return image;

    offCtx.drawImage(image, 0, 0);
    const frame = offCtx.getImageData(0, 0, offscreen.width, offscreen.height);
    const data = frame.data;

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const spread = Math.max(r, g, b) - Math.min(r, g, b);
      if (r >= threshold && g >= threshold && b >= threshold && spread <= 18) {
        data[i + 3] = 0;
      }
    }

    offCtx.putImageData(frame, 0, 0);
    return offscreen;
  }

  const jobs = Object.entries(ASSET_FILES).map(([key, src]) =>
    new Promise((resolve) => {
      const image = new Image();
      image.onload = () => resolve({ key, ok: true, image, src });
      image.onerror = () => resolve({ key, ok: false, image: null, src });
      image.src = src;
    })
  );

  const results = await Promise.all(jobs);
  for (const result of results) {
    if (result.ok) {
      state.assets.images[result.key] = chromaKeys.has(result.key)
        ? removeNearWhiteBackground(result.image)
        : result.image;
    }
    else state.assets.failures.push(result.src);
  }
  state.assets.loaded = true;
}

// Input and button event wiring.
function mapMouseToCanvas(event) {
  const rect = canvas.getBoundingClientRect();
  const sx = WIDTH / rect.width;
  const sy = HEIGHT / rect.height;
  input.mouseX = clamp((event.clientX - rect.left) * sx, 0, WIDTH);
  input.mouseY = clamp((event.clientY - rect.top) * sy, 0, HEIGHT);
}

function setupEvents() {
  window.addEventListener("keydown", (event) => {
    input.keys.add(event.key.toLowerCase());
    input.codes.add(event.code);

    if (event.code === "KeyF") {
      event.preventDefault();
      toggleFullscreen();
    }

    if (event.key.toLowerCase() === "r" && state.mode !== "playing") {
      startMatch();
    }

    if (event.key.toLowerCase() === "enter" && state.mode === "menu") {
      startMatch();
    }
  });

  window.addEventListener("keyup", (event) => {
    input.keys.delete(event.key.toLowerCase());
    input.codes.delete(event.code);
  });

  canvas.addEventListener("mousemove", mapMouseToCanvas);
  canvas.addEventListener("mousedown", (event) => {
    mapMouseToCanvas(event);
    input.mouseDown = true;
    audio.ensureContext();
  });
  window.addEventListener("mouseup", () => {
    input.mouseDown = false;
  });

  if (menuHumanCount) {
    menuHumanCount.addEventListener("change", () => {
      setHumanPlayerCount(menuHumanCount.value);
    });
  }

  if (resultHumanCount) {
    resultHumanCount.addEventListener("change", () => {
      setHumanPlayerCount(resultHumanCount.value);
    });
  }

  startBtn.addEventListener("click", () => startMatch());
  restartBtn.addEventListener("click", () => startMatch());
  if (fullscreenBtn) {
    fullscreenBtn.addEventListener("click", () => toggleFullscreen());
  }

  window.addEventListener("gamepadconnected", () => {
    state.controllerPollTimer = 0;
    updateControllerStatus();
  });
  window.addEventListener("gamepaddisconnected", () => {
    state.controllerPollTimer = 0;
    updateControllerStatus();
  });

  document.addEventListener("fullscreenchange", updateFullscreenButton);
  document.addEventListener("webkitfullscreenchange", updateFullscreenButton);
}

// Fullscreen toggle helper.
function getFullscreenElement() {
  return (
    document.fullscreenElement ||
    document.webkitFullscreenElement ||
    document.mozFullScreenElement ||
    document.msFullscreenElement ||
    null
  );
}

function updateFullscreenButton() {
  if (!fullscreenBtn) return;
  fullscreenBtn.textContent = getFullscreenElement() ? "Exit Fullscreen (F)" : "Fullscreen (F)";
}

async function requestElementFullscreen(element) {
  if (element.requestFullscreen) {
    await element.requestFullscreen();
    return;
  }
  if (element.webkitRequestFullscreen) {
    await element.webkitRequestFullscreen();
    return;
  }
  if (element.mozRequestFullScreen) {
    await element.mozRequestFullScreen();
    return;
  }
  if (element.msRequestFullscreen) {
    await element.msRequestFullscreen();
  }
}

async function exitAnyFullscreen() {
  if (document.exitFullscreen) {
    await document.exitFullscreen();
    return;
  }
  if (document.webkitExitFullscreen) {
    await document.webkitExitFullscreen();
    return;
  }
  if (document.mozCancelFullScreen) {
    await document.mozCancelFullScreen();
    return;
  }
  if (document.msExitFullscreen) {
    await document.msExitFullscreen();
  }
}

async function toggleFullscreen() {
  try {
    if (!getFullscreenElement()) {
      await requestElementFullscreen(canvasWrap || document.documentElement);
    } else {
      await exitAnyFullscreen();
    }
  } catch {
    // Browser may deny fullscreen in restricted contexts.
  } finally {
    updateFullscreenButton();
  }
}

let lastTime = 0;
let accumulator = 0;

// Browser frame callback using a fixed timestep simulation.
function frame(now) {
  const nowSec = now / 1000;
  const delta = clamp(nowSec - lastTime, 0, 0.1);
  lastTime = nowSec;
  accumulator += delta;

  while (accumulator >= FIXED_DT) {
    tick(FIXED_DT);
    accumulator -= FIXED_DT;
  }

  if (accumulator > 0) draw();
  state.controllerPollTimer -= delta;
  if (state.controllerPollTimer <= 0) {
    state.controllerPollTimer = 0.25;
    updateControllerStatus();
  }
  requestAnimationFrame(frame);
}

// Game boot sequence.
async function init() {
  setHumanPlayerCount(1);
  resetState();
  setupEvents();
  updateFullscreenButton();
  updateControllerStatus();
  await loadAssets();
  draw();

  requestAnimationFrame((ts) => {
    lastTime = ts / 1000;
    frame(ts);
  });
}

init();
