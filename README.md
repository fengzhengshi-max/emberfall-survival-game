# Emberfall — Last Light of the Hollow

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/fengzhengshi-max/emberfall-survival-game/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/fengzhengshi-max/emberfall-survival-game/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

Built for the [make.fun bounty “Make the best survival game”](https://make.fun/bounty/best-survival-game-20261130-2200) ($100).

A 2D top-down survival game. You are the last survivor in a hollow
ringed by dark woods. Chop wood and stone by day, pick berries, light a
campfire and raise walls before dark — because at night the wolves come.

## How to play

- **Day:** gather. Walk up to a tree, rock or berry bush and hold **E**
  (or hold the mouse button) to chop, mine or pick. Each node takes a
  few hits and yields wood, stone or berries.
- **Build:** press **1** campfire (5 wood, 3 stone), **2** wood wall
  (4 wood), **3** spike trap (3 wood, 2 stone), then click to place it
  in front of you. Campfires light the dark and keep wolves at bay;
  walls block them; spikes bite back.
- **Night:** wolves spawn at the forest edge and hunt you. Fight them
  with **Space** (axe swing) or hide behind fire and walls. Slain
  wolves drop meat — walk over it to pick it up.
- **Stay alive:** hunger drains constantly. Press **Q** to eat a berry,
  **F** to eat wolf meat. An empty belly drains health. If your health
  hits zero, the hollow claims you — press **R** to try again.
- **Score:** 100 points per dawn survived, 25 per wolf slain,
  10 per building raised.

## Controls

| Key | Action |
| --- | --- |
| WASD / arrows | Move |
| E (hold) / mouse hold | Gather from a nearby tree, rock or bush |
| Space | Axe attack |
| Q | Eat a berry |
| F | Eat wolf meat |
| 1 / 2 / 3 | Select campfire / wall / spike, click to place |
| Esc | Cancel building |
| Enter | Start (title screen) |
| R | Restart after death |

## Running it

No build step, no network, no dependencies. Serve the `game/` folder
with any static server — or run `node serve.ts` and open
http://localhost:8080/.

URL parameters: `?seed=N` picks the world seed (default 7);
`?shot=cover|night|gather|dawn` jumps to a screenshot preset.

## Tech

- Plain JavaScript ES modules + Canvas 2D, zero libraries.
- Seeded world generation (mulberry32): the same seed always builds
  the same forest.
- All sound effects are synthesized with WebAudio — no audio files.
- Day/night cycle, weather drizzle, campfire lighting, HUD with
  health, hunger, inventory, build menu and score.
