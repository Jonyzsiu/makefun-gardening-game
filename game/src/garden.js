// The garden itself: plots, tools, the day cycle, weather, pests and the
// market. No drawing here — draw.js reads this state and paints it.
import { CROPS, CROP_ORDER, GRID_COLS, GRID_ROWS, SEASON, WEATHERS } from './crops.js';
import { makeRng } from './rng.js';

export const SCREEN_PLAY = 'play';
export const SCREEN_END = 'end';

/** A fresh plot: untilled grass, no crop, dry soil. */
function freshPlot() {
  return { tilled: false, moist: 0, crop: null, stage: 0, pest: false, dryNights: 0, pestNights: 0 };
}

function pickWeather(rng) {
  const total = Object.values(WEATHERS).reduce((sum, w) => sum + w.weight, 0);
  let roll = rng.next() * total;
  for (const weather of Object.values(WEATHERS)) {
    roll -= weather.weight;
    if (roll <= 0) return weather.id;
  }
  return 'sunny';
}

/** A brand-new season. `seed` drives weather and pests. */
export function newGarden(seed) {
  const rng = makeRng(seed);
  const garden = {
    seed,
    rng,
    day: 1,
    coins: SEASON.startCoins,
    earned: 0,
    harvested: 0,
    sold: 0,
    tool: 'trowel',
    seedPick: 'glowberry',
    seeds: { ...SEASON.startSeeds },
    basket: { glowberry: 0, duskturnip: 0, emberpepper: 0, cloudcorn: 0, honeysquash: 0 },
    plots: Array.from({ length: GRID_COLS * GRID_ROWS }, () => freshPlot()),
    weather: pickWeather(rng),
    weatherLog: [],
    message: 'Welcome to Sunpatch Garden! Till a bed with the trowel (1).',
    screen: SCREEN_PLAY,
    grade: null,
    cursor: { col: 0, row: 0 },
    daySummary: '',
  };
  garden.weatherLog.push(garden.weather);
  return garden;
}

export function plotAt(garden, col, row) {
  if (col < 0 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS) return null;
  return garden.plots[row * GRID_COLS + col];
}

export function isRipe(plot) {
  return plot.crop !== null && plot.stage >= CROPS[plot.crop].growDays;
}

export function plotLabel(plot) {
  if (!plot.tilled) return 'wild grass';
  if (!plot.crop) return plot.moist > 0 ? 'tilled, damp bed' : 'tilled, dry bed';
  const crop = CROPS[plot.crop];
  if (isRipe(plot)) return `${crop.name}, ripe!`;
  return `${crop.name}, day ${plot.stage + 1} of ${crop.growDays}`;
}

/** Use the current tool on one plot. Returns true when something happened. */
export function useTool(garden, col, row) {
  const plot = plotAt(garden, col, row);
  if (!plot || garden.screen !== SCREEN_PLAY) return false;
  const tool = garden.tool;
  if (tool === 'trowel') {
    if (plot.tilled) { garden.message = 'That bed is already tilled.'; return false; }
    plot.tilled = true;
    garden.message = 'Tilled a fresh bed. Plant a seed (2).';
    return true;
  }
  if (tool === 'seeds') {
    if (!plot.tilled) { garden.message = 'Till the grass first (1).'; return false; }
    if (plot.crop) { garden.message = 'Something already grows here.'; return false; }
    const cropId = garden.seedPick;
    if (garden.seeds[cropId] <= 0) { garden.message = `Out of ${CROPS[cropId].name} seeds — buy more at the market.`; return false; }
    garden.seeds[cropId] -= 1;
    plot.crop = cropId;
    plot.stage = 0;
    plot.dryNights = 0;
    garden.message = `Planted ${CROPS[cropId].name}. Water it (3) so it grows tonight.`;
    return true;
  }
  if (tool === 'can') {
    if (!plot.tilled) { garden.message = 'Nothing to water on wild grass.'; return false; }
    if (plot.moist >= 2) { garden.message = 'That bed is already soaked.'; return false; }
    plot.moist = 2;
    garden.message = plot.crop ? `Watered the ${CROPS[plot.crop].name}.` : 'Watered the bed.';
    return true;
  }
  if (tool === 'hand') {
    if (!plot.crop) { garden.message = 'Nothing to pick here.'; return false; }
    if (!isRipe(plot)) { garden.message = `${CROPS[plot.crop].name} is not ripe yet — ${CROPS[plot.crop].growDays - plot.stage} more night(s).`; return false; }
    garden.basket[plot.crop] += 1;
    garden.harvested += 1;
    const name = CROPS[plot.crop].name;
    plot.crop = null;
    plot.stage = 0;
    plot.pest = false;
    plot.pestNights = 0;
    garden.message = `Picked a ${name}! Sell it at the market.`;
    return true;
  }
  if (tool === 'net') {
    if (!plot.pest) { garden.message = 'No aphids here to sweep.'; return false; }
    plot.pest = false;
    plot.pestNights = 0;
    garden.message = 'Swept the aphids away. The crop can breathe again.';
    return true;
  }
  return false;
}

/** Buy one seed of the given crop from the market. */
export function buySeed(garden, cropId) {
  const crop = CROPS[cropId];
  if (!crop || garden.screen !== SCREEN_PLAY) return false;
  if (garden.coins < crop.seedCost) {
    garden.message = `Not enough coins for ${crop.name} seeds (${crop.seedCost}c).`;
    return false;
  }
  garden.coins -= crop.seedCost;
  garden.seeds[cropId] += 1;
  garden.message = `Bought a ${crop.name} seed for ${crop.seedCost}c.`;
  return true;
}

/** Sell everything in the basket at market prices. */
export function sellBasket(garden) {
  if (garden.screen !== SCREEN_PLAY) return 0;
  let total = 0;
  let count = 0;
  for (const cropId of CROP_ORDER) {
    const n = garden.basket[cropId];
    if (n > 0) {
      total += n * CROPS[cropId].sellPrice;
      count += n;
      garden.basket[cropId] = 0;
    }
  }
  if (count === 0) {
    garden.message = 'Your basket is empty — harvest something ripe first (4).';
    return 0;
  }
  garden.coins += total;
  garden.earned += total;
  garden.sold += count;
  garden.message = `Sold ${count} crop${count > 1 ? 's' : ''} for ${total} coins!`;
  return total;
}

/** Cycle the chosen seed forward (Q) or backward. */
export function cycleSeed(garden, step) {
  const index = CROP_ORDER.indexOf(garden.seedPick);
  const next = (index + step + CROP_ORDER.length) % CROP_ORDER.length;
  garden.seedPick = CROP_ORDER[next];
  garden.message = `${CROPS[garden.seedPick].name} seeds chosen. ${CROPS[garden.seedPick].blurb}`;
}

/** One overnight step: growth, drying, pests, weather, then a new day. */
export function endDay(garden) {
  if (garden.screen !== SCREEN_PLAY) return;
  const notes = [];
  const rain = WEATHERS[garden.weather].rain;
  let grown = 0;
  let stalled = 0;
  let wilted = 0;
  for (const plot of garden.plots) {
    if (!plot.tilled) continue;
    if (rain) plot.moist = 2;
    if (!plot.crop) {
      plot.moist = Math.max(0, plot.moist - 1);
      continue;
    }
    if (plot.pest) {
      plot.pestNights += 1;
      if (plot.pestNights >= 2) {
        plot.stage = Math.max(0, plot.stage - 1);
        plot.pestNights = 0;
        wilted += 1;
      }
      plot.moist = Math.max(0, plot.moist - 1);
      continue;
    }
    if (plot.moist > 0) {
      if (plot.stage < CROPS[plot.crop].growDays) {
        plot.stage += 1;
        grown += 1;
      }
      plot.dryNights = 0;
    } else {
      plot.dryNights += 1;
      stalled += 1;
      if (plot.dryNights >= 2 && plot.stage > 0) {
        plot.stage -= 1;
        plot.dryNights = 0;
        wilted += 1;
      }
    }
    plot.moist = Math.max(0, plot.moist - 1);
  }
  // Aphids drift in overnight onto a grown, unguarded crop.
  const hosts = garden.plots.filter((p) => p.crop && !p.pest && p.stage >= 1);
  if (hosts.length > 0 && garden.rng.chance(0.35)) {
    const host = garden.rng.pick(hosts);
    host.pest = true;
    host.pestNights = 0;
    notes.push('Aphids settled on a crop — sweep them off with the net (5).');
  }
  if (garden.weather === 'storm') {
    const grownPlots = garden.plots.filter((p) => p.crop && p.stage > 0);
    if (grownPlots.length > 0) {
      const victim = garden.rng.pick(grownPlots);
      victim.stage = Math.max(0, victim.stage - 1);
      notes.push(`The storm battered a ${CROPS[victim.crop].name}.`);
    }
  }
  if (grown > 0) notes.push(`${grown} crop${grown > 1 ? 's' : ''} grew overnight.`);
  if (stalled > 0) notes.push(`${stalled} thirsty crop${stalled > 1 ? 's' : ''} stalled — water them.`);
  if (wilted > 0) notes.push(`${wilted} crop${wilted > 1 ? 's' : ''} wilted back a stage.`);
  if (rain) notes.push('Rain soaked every bed.');
  garden.daySummary = notes.join(' ');
  garden.day += 1;
  if (garden.day > SEASON.length) {
    garden.screen = SCREEN_END;
    garden.grade = gradeSeason(garden);
    garden.message = 'The season is over!';
    return;
  }
  garden.weather = pickWeather(garden.rng);
  garden.weatherLog.push(garden.weather);
  garden.message = `Day ${garden.day} of ${SEASON.length} — ${WEATHERS[garden.weather].name}. ${WEATHERS[garden.weather].blurb} ${garden.daySummary}`;
}

/** Season grade from coins earned at the market. */
export function gradeSeason(garden) {
  const earned = garden.earned;
  if (earned >= 180) return 'S';
  if (earned >= SEASON.goal) return 'A';
  if (earned >= 80) return 'B';
  if (earned >= 40) return 'C';
  return 'D';
}

/** Counts used by the HUD and the end screen. */
export function gardenStats(garden) {
  const ripe = garden.plots.filter(isRipe).length;
  const growing = garden.plots.filter((p) => p.crop && !isRipe(p)).length;
  const tilled = garden.plots.filter((p) => p.tilled).length;
  const pests = garden.plots.filter((p) => p.pest).length;
  const basketCount = CROP_ORDER.reduce((sum, id) => sum + garden.basket[id], 0);
  const seedCount = CROP_ORDER.reduce((sum, id) => sum + garden.seeds[id], 0);
  return { ripe, growing, tilled, pests, basketCount, seedCount };
}
