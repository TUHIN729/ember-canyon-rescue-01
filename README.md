# Ember Canyon Rescue

[![make.fun bounty](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/TUHIN729/ember-canyon-rescue-01/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/TUHIN729/ember-canyon-rescue-01/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)

A complete, original flight game for the desktop browser, built for the
[make.fun "Make the best flight game" bounty](https://make.fun/bounty/best-flight-game-20261220-1200).
Sunset over a red-rock canyon: you fly the only water bomber on the river.
Take off from the home strip, thread the smoke gates, skim the bright river
to scoop a tank of water, douse three fires creeping toward the villages,
and land home before dark — with fuel, hull and heat all arguing back.

## How to play

Open `game/index.html` in a desktop browser (or `node serve.ts`, then
http://localhost:8080). No network request, no build step.

- **The sortie** — take off, thread three smoke gates (dead-centre hits pay
  a bonus and build your combo), scoop from the river between fires, drop
  water on Fire 1–3 (graded by where it lands; a partial soak sends you
  back to scoop again), then land on the home strip and stop. Hull, fuel
  and time bonuses reward a clean, quick rescue.
- **The flying** — a real little flight model: lift and stall speed (flaps
  lower it), bank-to-turn with crosswind and gusts that build as the sortie
  goes on, throttle/drag energy, scoop drag on the step, fire heat that
  cooks the hull if you linger low, ground handling and hard-landing damage.
- **Controls** — `W`/`S` throttle, `↑`/`↓` pitch, `←`/`→` or `A`/`D` bank,
  `F` flaps, `B` brake, hold `Shift` to scoop, `Space` or click to drop
  water, `P` pause, `R` restart, `M` mute. The mouse steers like a stick.
- **Instruments** — compass tape with heading, airspeed and altitude tapes,
  vertical speed, artificial horizon, throttle/fuel/water/hull gauges, a
  rescue-route strip and stall, wall, fuel and heat warnings. Synthesised
  WebAudio radial engine, wind, splash and chimes; no audio files.

## Layout

- `game/index.html` — the page; loads `game/src/main.js`
- `game/src/flight-model.js` — lift, drag, stall, turns, gusts, touchdowns
- `game/src/missions.js` — the rescue sortie, drop grading, final medal
- `game/src/render-world.js` — chase-camera projection, canyon, river, fires
- `game/src/aircraft.js` — the red-and-cream water bomber in chase view
- `game/src/hud.js` — lit instruments, route strip, title and end screens
- `game/src/input.js` — keyboard and mouse-stick controls
- `game/src/audio.js` — synthesised engine, wind and chimes
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=`)
- `game/src/main.js` — game loop, stages, scoops, drops, scoring
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json` with `vendor/makefun-game.ts`
- `serve.ts` — tiny static server for local play-testing

## Screenshots

`screenshots/` holds four real renders of the game's own code: the cover
climb toward the first smoke gate, a hard bank through the canyon bend,
the water drop over Fire 1, and the landing flare over the home strip.

MIT licensed — see `LICENSE`.
