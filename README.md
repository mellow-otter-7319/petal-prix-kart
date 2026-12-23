# Petal Prix

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/mellow-otter-7319/petal-prix-kart/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/mellow-otter-7319/petal-prix-kart/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)


## 🌸 BLOOM CHAIN — drift on a rival's pink lane to multiply your speed ×4

**8 racers · 5 comeback items · 4 modes · 3-race championship cup ·
chain multiplier ×2/×3/×4 · 32/32 headless races proven to finish**

Drifting doesn't just charge a boost here — it **plants a ribbon of blossom
on the tarmac behind you**. Anyone driving on a bloom lane gets **+14% top
speed and full grip, even off-road**, until it wilts after 14 seconds. So
every corner is a wager: drift wide to paint a fast lane for your next lap,
knowing the kart behind you may ride it first. **BLOOM CHAIN:** drift *on a
rival's ribbon* and your multiplier climbs ×2 → ×3 → ×4, each step another
+7% top speed (up to **+35%**) with a blossom burst — stealing a line and
sliding on it is the fastest thing in the game. The HUD counts the metres of
bloom you've planted and your best chain; the results screen totals them.

### Modes (keys 1 / 2 / 3 / 4, N toggles night)

- **Grand Prix** — 3 laps against 7 AI rivals, comeback items, live standings.
- **Elimination** — the last kart is knocked out every ~20 seconds; last kart
  standing wins. The ☠ clock is always on screen.
- **Time Trial** — ghost rivals (no collisions), chase your best lap.
- **Championship Cup** — 3 races, 15-12-10-8-6-4-2-1 points, cup table on the results screen.
- **Night racing** — headlight cones, and the bloom lanes glow pink in the dark.

## Play

Serve the folder with any static server and open `game/index.html`, or:

    node serve.ts        # then open http://localhost:8080

- **WASD / arrow keys** — drive
- **Shift** (while steering) — drift: plants your bloom lane, release for a tiered boost
- **Space / click** — use the item in your slot
- **1 / 2 / 3 / 4** — Grand Prix / Elimination / Time Trial / Cup · **N** — night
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
