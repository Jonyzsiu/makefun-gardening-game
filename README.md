# Sunpatch Garden

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/Jonyzsiu/makefun-gardening-game/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/Jonyzsiu/makefun-gardening-game/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

A complete gardening game that runs in a desktop browser from plain static
files — no build step, no network requests, no libraries.

## The game

You run a small garden through a 14-day season called Sunseason. Till wild
grass into beds, plant five original crops, water them so they grow
overnight, sweep aphids off with the bug net, harvest ripe crops into your
basket and sell them at the market. Earn **120 coins** before the season
ends to make your goal — and chase the S grade at 180.

- **Five crops, five schedules:** Glowberry (2 days, 6c), Dusk Turnip
  (3 days, 10c), Ember Pepper (4 days, 15c), Cloud Corn (5 days, 20c) and
  Honey Squash (6 days, 28c). Fast crops pay little and often; slow crops
  pay a lot but tie a bed up for most of the season.
- **Water and soil carry between days:** a watered bed grows overnight, a
  dry bed stalls, and two dry nights in a row wilts a crop back a stage.
  Rain waters every bed for free; a storm waters them and batters one.
- **Pests:** aphids drift in overnight and stall growth until you sweep
  them off with the net.
- **Season calendar:** all 14 days on screen, ticked off as they pass, with
  the weather of the day and a goal progress bar.

## How to play

- **Mouse:** click a bed to use the tool in hand; click a tool, a seed row
  (click once to choose, again to buy) or a button in the sidebar.
- **Keyboard:** `1`–`5` pick a tool, `Q` cycles seeds, `S` sells the basket,
  `N` / `Enter` ends the day, arrow keys move the cursor, `Space` uses the
  tool on the cursor's bed, `R` restarts the season.
- The tool in hand follows your pointer, so the watering can is visibly
  held. Ripe crops glow gold.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` into the output directory and
writes `dossier.json` with the vendored make.fun library.

## Screenshots

The four screenshots in `screenshots/` are deterministic scenes of the
game's own code, staged by `game/src/scenes.js` behind `?shot=`:

1. `1-start.jpg` — day 1, first beds tilled, planted and watered
2. `2-grow.jpg` — day 8, beds full of crops at several growth stages
3. `3-harvest.jpg` — day 12, ripe crops glowing, basket filling up
4. `4-end.jpg` — the end-of-season screen with grade and totals

## Files

- `game/index.html` — the page
- `game/src/main.js` — boot, loop, canvas scaling, sound blips
- `game/src/garden.js` — plots, tools, the day cycle, weather, pests, market
- `game/src/crops.js` — the seed catalogue, tools, weather and season
- `game/src/draw.js` — all canvas art: beds, crops, HUD, calendar, end screen
- `game/src/input.js` — mouse and keyboard
- `game/src/scenes.js` — the deterministic `?shot=` screenshot scenes
- `game/src/rng.js` — the seeded random source
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see `LICENSE`.
