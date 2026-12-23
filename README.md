# Petal Prix

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/mellow-otter-7319/petal-prix-kart/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/mellow-otter-7319/petal-prix-kart/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

A blossom-country kart racer in plain canvas: eight karts on a kerbed circuit
with a lake, grandstand and a gravel shortcut, comeback items (turbo, bubble
shield, slick puddle, homing comet), drift boosts, boost pads and petal
pickups over three laps against seven AI rivals.

## Play

Serve the folder with any static server and open `game/index.html`, or:

    node serve.ts        # then open http://localhost:8080

- **WASD / arrow keys** — drive
- **Shift** (while steering) — drift; release for a tiered boost
- **Space / click** — use the item in your slot
- **R** — race again after the finish

Grab the golden `?` boxes for items — the further back you are, the stronger
the roll. Five petals earn a boost. The gravel chord across the western
hairpin is shorter but slower: find it, and the boost pads on its exit make
it pay.

## Structure

- `game/src/track.js` — circuit spline, shortcut, pickups, decoration
- `game/src/race.js` — simulation: physics, drifting, AI, items, standings
- `game/src/render.js` — canvas rendering and broadcast HUD
- `game/src/main.js` — input, WebAudio synth, loop, screenshot scenes
- `main.ts` — hands `game/` and `screenshots/` to the grader with a dossier

No dependencies, no network requests: everything loads from `game/`.
