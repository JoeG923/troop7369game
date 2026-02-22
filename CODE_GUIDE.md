# Code Guide

This file explains the game code in normal language, no advanced programming background required.

## Big Idea
The game runs in a loop:
1. Read controls.
2. Update the game world.
3. Draw the new frame.
4. Repeat about 60 times per second.

That is the heart of almost every real-time game.

## How `game.js` is organized

## 1) Setup and settings (top of file)
At the top, the code grabs important page elements and defines constants:
- map size
- win condition
- HP and damage values
- team colors
- controls for each player

Think of this section as the "rulebook" and "control map".

## 2) Data tables
These objects define behavior without writing lots of repeated code:
- `WEAPON_CONFIGS`: how each weapon behaves
- `PICKUP_TYPES`: color, respawn time, and duration of pickups
- `OBSTACLES`: where walls and barriers are
- `PICKUP_SPAWNS`: where pickups appear
- `ROBOT_SPAWNS`: where turrets appear

These tables let you tune gameplay quickly.

## 3) Live game state
The `state` object stores what is happening right now:
- players, bullets, flags
- robots and pickups
- scores and timer
- visual effects

If you want to know "what is happening now", look in `state`.

## 4) Utility helpers
Functions like `clamp`, `dist2`, and `normalize` do common math tasks.
This keeps the rest of the code cleaner.

## 5) Audio engine
`class AudioEngine` creates music and sound effects directly in code.
No MP3 files needed. It synthesizes sounds with oscillators.

## 6) Entity creation
Functions like `createPlayer`, `createFlag`, `createPickup`, `createRobot` build game objects with default values.

## 7) Match flow
`resetState()` creates a fresh match.
`startMatch()` begins gameplay.
`endMatch()` freezes gameplay and shows the winner.

## 8) Input system
`controlIntent(player)` merges keyboard, mouse, and gamepad input into one "intent":
- move direction
- whether the player is trying to shoot

This is why many control types can work together.

`getConnectedGamepads()` and `updateControllerStatus()` keep a live
"Controllers connected" message on the menu/result screens so players can confirm
Bluetooth/USB controller mapping before the round starts.

## 9) Combat
`attemptShoot(player)` creates bullets.
`applyDamage(target, amount, ...)` handles:
- shields
- HP reduction
- elimination

`updateBullets(dt)` moves bullets and checks collisions.

## 10) Objectives and map systems
`updateFlags(dt)` handles steal/return/capture behavior.
`updatePickups(dt)` handles pickup collect + respawn.
`updateRobots(dt)` controls popup turrets.
`updateAiPlayer(dt)` decides how bots push lanes, defend, chase pickups, and reposition
when they cannot take a legal shot yet.

## 11) Frame updates
`updateGame(dt)` is the main simulation step when the game is running.
It calls all the update functions in order.

## 12) Drawing (rendering)
Functions like `drawField`, `drawPlayer`, `drawBullets`, `drawPickups` paint the scene.
`draw()` calls all of them each frame.

## 13) Game loop
`frame(now)` runs every animation frame.
It uses fixed timestep updates for consistent behavior.

## 14) Debug/testing hooks
`renderGameToText()` returns a JSON summary of the current game state.
`window.advanceTime(ms)` lets automated tests step the game forward in controlled chunks.

This is how Playwright tests can validate gameplay deterministically.

## 15) Startup
`init()` is the boot function:
1. reset game state
2. wire input events
3. load image assets
4. start animation loop

## If you want to change something
- Want different weapon damage or fire speed? Edit `WEAPON_CONFIGS`.
- Want more pickups? Add entries to `PICKUP_SPAWNS`.
- Want more walls? Add entries to `OBSTACLES`.
- Want different controls? Edit `CONTROL_PROFILES`.

## Mental model to remember
The code has two jobs:
1. Simulate the world (`update...` functions)
2. Show the world (`draw...` functions)

When debugging, always ask:
- Is the data wrong? (update bug)
- Or is the drawing wrong? (render bug)
