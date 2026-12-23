# Petal Prix

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/mellow-otter-7319/petal-prix-kart/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/mellow-otter-7319/petal-prix-kart/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)


## 🌸 DRIFT TO BLOOM — your drift paints a pink fast lane rivals can steal

**8 racers · 5 comeback items · 3 modes · 3 laps · 1 gravel shortcut ·
every seed proven to finish (24/24 headless races across all modes)**

Drifting doesn't just charge a boost here — it **plants a ribbon of blossom
on the tarmac behind you**. Anyone driving on a bloom lane gets **+14% top
speed and full grip, even off-road**, until it wilts after 14 seconds. So
every corner is a wager: drift wide to paint a fast lane for your next lap,
knowing the kart behind you may ride it first. The HUD counts the metres of
bloom you've planted; the results screen totals them.

### Modes (keys 1 / 2 / 3, N toggles night)

- **Grand Prix** — 3 laps against 7 AI rivals, comeback items, live standings.
- **Elimination** — the last kart is knocked out every ~20 seconds; last kart
  standing wins. The ☠ clock is always on screen.
- **Time Trial** — ghost rivals (no collisions), chase your best lap.
- **Night racing** — headlight cones, and the bloom lanes glow pink in the dark.

## Play

Serve the folder with any static server and open `game/index.html`, or:

    node serve.ts        # then open http://localhost:8080

- **WASD / arrow keys** — drive
- **Shift** (while steering) — drift: plants your bloom lane, release for a tiered boost
- **Space / click** — use the item in your slot
- **1 / 2 / 3** — Grand Prix / Elimination / Time Trial · **N** — night
- **R** — race again after the finish

Grab the golden `?` boxes for items — the further back you are, the stronger
the roll (turbo, triple turbo, bubble shield, slick puddle, homing comet).
Five petals earn a boost. The gravel chord across the western hairpin is
shorter but slower — unless you bloom it first: a planted lane keeps full
speed on gravel and grass alike.

## Structure

- `game/src/track.js` — circuit spline, shortcut, pickups, decoration
- `game/src/race.js` — simulation: bloom-lane planting/grip, physics, AI, items, modes, standings
- `game/src/render.js` — canvas rendering: bloom ribbons, night headlights, broadcast HUD
- `game/src/main.js` — input, WebAudio synth, loop, screenshot scenes
- `main.ts` — hands `game/` and `screenshots/` to the grader with a dossier

No dependencies, no network requests: everything loads from `game/`.
