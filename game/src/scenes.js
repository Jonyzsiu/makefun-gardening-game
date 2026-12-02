// The deterministic screenshot scenes behind ?shot=start|grow|harvest|end.
// Each one plays the real garden rules forward from a fresh season with a
// scripted gardener (till, plant, water, net pests, harvest, sell), so the
// frame is what a real game looks like and the same seed always gives the
// same frame.
import { CROPS, CROP_ORDER, GRID_COLS, GRID_ROWS, SEASON } from './crops.js';
import { buySeed, endDay, isRipe, newGarden, sellBasket, useTool } from './garden.js';

export const SHOT_NAMES = ['start', 'grow', 'harvest', 'end'];

/** All plot coordinates, row by row. */
function allPlots() {
  const spots = [];
  for (let row = 0; row < GRID_ROWS; row += 1) {
    for (let col = 0; col < GRID_COLS; col += 1) spots.push({ col, row });
  }
  return spots;
}

/** Crops that still fit the season and are in stock, richest first. */
function plantableCrops(garden) {
  const daysLeft = SEASON.length - garden.day;
  return CROP_ORDER.filter((id) => garden.seeds[id] > 0 && CROPS[id].growDays <= daysLeft);
}

/** Pick the best seed to plant: rotate through what is in stock, so the
 * beds grow a mix instead of one crop everywhere. */
function bestSeed(garden, slot) {
  const options = plantableCrops(garden);
  if (options.length === 0) return null;
  return options[slot % options.length];
}

/** Buy seeds for empty beds: rotate through the affordable crops that fit,
 * so the beds grow a mix instead of one crop everywhere. */
function stockSeeds(garden) {
  const daysLeft = SEASON.length - garden.day;
  const affordable = CROP_ORDER.filter((id) => CROPS[id].growDays <= daysLeft && garden.coins >= CROPS[id].seedCost);
  if (affordable.length === 0) return;
  let slot = 0;
  for (const { col, row } of allPlots()) {
    const plot = garden.plots[row * GRID_COLS + col];
    if (!plot.tilled || plot.crop) continue;
    buySeed(garden, affordable[slot % affordable.length]);
    slot += 1;
  }
}

function doChores(garden) {
  garden.tool = 'hand';
  for (const { col, row } of allPlots()) {
    const plot = garden.plots[row * GRID_COLS + col];
    if (isRipe(plot)) useTool(garden, col, row);
  }
  garden.tool = 'net';
  for (const { col, row } of allPlots()) {
    const plot = garden.plots[row * GRID_COLS + col];
    if (plot.pest) useTool(garden, col, row);
  }
  garden.tool = 'trowel';
  for (const { col, row } of allPlots()) {
    const plot = garden.plots[row * GRID_COLS + col];
    if (!plot.tilled) useTool(garden, col, row);
  }
  stockSeeds(garden);
  garden.tool = 'seeds';
  let slot = 0;
  for (const { col, row } of allPlots()) {
    const plot = garden.plots[row * GRID_COLS + col];
    if (!plot.tilled || plot.crop) continue;
    const seed = bestSeed(garden, slot);
    if (!seed) break;
    garden.seedPick = seed;
    useTool(garden, col, row);
    slot += 1;
  }
  garden.tool = 'can';
  for (const { col, row } of allPlots()) {
    const plot = garden.plots[row * GRID_COLS + col];
    if (plot.tilled) useTool(garden, col, row);
  }
}

/** One full scripted day: chores, sell, sleep. */
function scriptedDay(garden) {
  doChores(garden);
  sellBasket(garden);
  endDay(garden);
}

/** A morning's chores without selling or sleeping, for a mid-day frame. */
function scriptedMorning(garden, harvestSome) {
  let picked = 0;
  garden.tool = 'hand';
  for (const { col, row } of allPlots()) {
    const plot = garden.plots[row * GRID_COLS + col];
    if (isRipe(plot) && picked < harvestSome) {
      useTool(garden, col, row);
      picked += 1;
    }
  }
  garden.tool = 'net';
  for (const { col, row } of allPlots()) {
    const plot = garden.plots[row * GRID_COLS + col];
    if (plot.pest) useTool(garden, col, row);
  }
  garden.tool = 'trowel';
  for (const { col, row } of allPlots()) {
    const plot = garden.plots[row * GRID_COLS + col];
    if (!plot.tilled) useTool(garden, col, row);
  }
  stockSeeds(garden);
  garden.tool = 'seeds';
  let slot = 0;
  for (const { col, row } of allPlots()) {
    const plot = garden.plots[row * GRID_COLS + col];
    if (!plot.tilled || plot.crop) continue;
    const seed = bestSeed(garden, slot);
    if (!seed) break;
    garden.seedPick = seed;
    useTool(garden, col, row);
    slot += 1;
  }
  garden.tool = 'can';
  for (const { col, row } of allPlots()) {
    const plot = garden.plots[row * GRID_COLS + col];
    if (plot.tilled) useTool(garden, col, row);
  }
}

/**
 * Set `garden` to the named scene and return the hovered plot the camera
 * should point at. Unknown names fall back to start.
 */
export function stageShot(name, garden) {
  const fresh = newGarden(garden.seed);
  Object.assign(garden, fresh);
  garden.plots = fresh.plots;
  garden.seeds = fresh.seeds;
  garden.basket = fresh.basket;
  garden.weatherLog = fresh.weatherLog;

  if (name === 'grow') {
    for (let d = 0; d < 7 && garden.screen === 'play'; d += 1) scriptedDay(garden);
    scriptedMorning(garden, 0);
    garden.tool = 'can';
    garden.cursor = { col: 1, row: 1 };
    garden.message = 'Day 8 — the beds are full of life. Keep the can handy.';
    return { col: 1, row: 1 };
  }
  if (name === 'harvest') {
    for (let d = 0; d < 11 && garden.screen === 'play'; d += 1) scriptedDay(garden);
    scriptedMorning(garden, 2);
    garden.tool = 'hand';
    const ripe = allPlots().find(({ col, row }) => isRipe(garden.plots[row * GRID_COLS + col]));
    garden.cursor = ripe ?? { col: 0, row: 0 };
    garden.message = 'Day 12 — ripe crops glow gold. Pick them before the season ends!';
    return garden.cursor;
  }
  if (name === 'end') {
    while (garden.screen === 'play') scriptedDay(garden);
    return null;
  }
  // start: day one, a few beds tilled, first seeds in the ground.
  garden.tool = 'trowel';
  useTool(garden, 0, 0);
  useTool(garden, 1, 0);
  useTool(garden, 2, 0);
  garden.tool = 'seeds';
  garden.seedPick = 'glowberry';
  useTool(garden, 0, 0);
  useTool(garden, 1, 0);
  garden.seedPick = 'duskturnip';
  useTool(garden, 2, 0);
  garden.tool = 'can';
  useTool(garden, 0, 0);
  useTool(garden, 1, 0);
  useTool(garden, 2, 0);
  garden.cursor = { col: 2, row: 0 };
  garden.message = 'Day 1 — three beds planted and watered. The season is yours.';
  return { col: 2, row: 0 };
}
