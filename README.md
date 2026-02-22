# 6-7 Brain Rot CTF, by BSA Troop 7369

A 2v2 capture-the-flag browser game with local multiplayer (1 to 4 humans), bots, powerups, and warzone-style combat.

## Game Snapshot
- Blue team vs Red team.
- First team to `10` coins wins.
- Eliminations give `1` coin, flag captures give `2` coins.
- You can only damage enemies while they are in your team half.
- Players have `100 HP` (`4` hits to eliminate), plus a one-shot shield on spawn.
- Every player has a unique hat so you can tell them apart quickly.
- Every match starts with a short countdown before movement/combat begins.

## Controls
### Player slots
- `P1`: `WASD` (or arrows) + mouse aim, shoot with mouse click or `Space`
- `P2`: `IJKL`, shoot with `Right Shift`
- `P3`: `TFGH`, shoot with `Y`
- `P4`: Numpad `8/4/5/6`, shoot with `Numpad 0`

### Gamepads (up to 4)
- Bluetooth and USB controllers are supported via the browser Gamepad API.
- Mapping by connected order: `C1 -> P1`, `C2 -> P2`, `C3 -> P3`, `C4 -> P4`
- Left stick: move
- Right stick: aim
- `RT` or `A`: shoot
- The start and result screens show a live controller status line so you can verify mapping before a round.

### Global
- `Enter`: start from menu
- `R`: restart after game over
- `F`: toggle fullscreen
- `Fullscreen (F)` button: click to toggle fullscreen if keyboard shortcut is blocked

## Human Player Selection
At the **start menu** and **play again screen**, choose `1` to `4` human players.
- Remaining slots are bot controlled.
- Human slots are distributed across teams first to keep matches fair.
- Bot aim/movement pressure scales by human count to keep games fun at any party size.

## Powerups and pickups
- `SPE`: speed boost
- `RAP`: faster firing
- `SHI`: shield restore
- `MED`: medkit
- `MIN`: minigun (10 seconds)
- `WEA`: temporary rifle/scatter weapon

## Run locally
Requirements:
- Modern browser
- Python 3

Start a server (example port):

```bash
python3 -m http.server 5174
```

Open:
- `http://127.0.0.1:5174`

## GitHub Pages hosting
This repo is configured to deploy automatically to GitHub Pages from `main` using:
- `.github/workflows/pages.yml`

Expected site URL:
- `https://joeg923.github.io/troop7369game/`

Notes:
- Deploy runs automatically on each push to `main`.
- First deployment can take a minute or two after the workflow starts.
- If Pages is disabled in repo settings, enable Pages and select `GitHub Actions` as the source.

## Generate/refresh art (Gemini)
This project includes a Gemini image generator script for field, logo, faces, hats, weapons, props, and pickups.

```bash
node tools/generate_assets.mjs
```

Defaults:
- Env file: `../AlbumCreator/codex_album/env`
- Model: `gemini-2.5-flash-image`

Optional overrides:
- `GEMINI_ENV_FILE`
- `GEMINI_API_KEY`
- `GEMINI_IMAGE_MODEL`

## Testing
### Fast syntax checks
```bash
node --check game.js
node --check tools/generate_assets.mjs
node --check tools/test_gameplay_quality.mjs
```

### Integration gameplay quality test
```bash
node tools/test_gameplay_quality.mjs
```

This test verifies:
- title and menu updates
- keyboard/controller control instructions on menu
- countdown start flow
- 1-4 human control assignment
- powerup weapon damage behavior
- bots obey legal-shot rules and still stay active
- per-slot movement input response
- anti-sticking collision behavior
- end screen rendering

Artifacts are saved in:
- `output/web-game/tests/`

## Project map
- `.github/workflows/pages.yml`: GitHub Pages deployment workflow
- `index.html`: layout and overlay screens
- `styles.css`: page and overlay styling
- `game.js`: game loop, AI, physics, rendering, audio
- `assets/generated/`: generated art assets
- `tools/generate_assets.mjs`: Gemini art pipeline
- `tools/test_gameplay_quality.mjs`: integration test script
- `CODE_GUIDE.md`: plain-language code walkthrough

## Code cleanup notes
- Movement and collision code is centralized in `updatePlayers()`, `moveWithWalls()`, and `resolvePlayerCollisions()` to avoid sticky-player behavior.
- Human-vs-bot slot assignment is centralized in `assignPlayerControlModes()` so 1-4 human player setups remain consistent.
- Audio is centralized in `AudioEngine` so SFX and music changes stay in one place.

## Troubleshooting
- Blank page: run from `http://`, not `file://`.
- Unresponsive controls: click inside the game once.
- Gamepads not detected: connect pad first, then press any button.
- Port in use: switch to another port (`python3 -m http.server <port>`).
