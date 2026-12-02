// The seed catalogue of Sunpatch Garden: five original crops, each with its own
// schedule, price and look. Fast crops pay little and often; slow crops pay
// a lot but tie a bed up for most of the season, so the choice of what to
// plant now is the game's central decision.
export const CROPS = {
  glowberry: {
    id: 'glowberry',
    name: 'Glowberry',
    seedCost: 2,
    sellPrice: 6,
    growDays: 2,
    blurb: 'Quick and bright. Two days from seed to basket.',
    sprout: '#7ec850',
    leaf: '#3f9e3a',
    fruit: '#ff5a7a',
    fruitShape: 'berry',
  },
  duskturnip: {
    id: 'duskturnip',
    name: 'Dusk Turnip',
    seedCost: 3,
    sellPrice: 10,
    growDays: 3,
    blurb: 'Hardy roots. Likes a steady drink.',
    sprout: '#8fd06a',
    leaf: '#4a7d2e',
    fruit: '#b98ae0',
    fruitShape: 'root',
  },
  emberpepper: {
    id: 'emberpepper',
    name: 'Ember Pepper',
    seedCost: 4,
    sellPrice: 15,
    growDays: 4,
    blurb: 'Slow heat. Worth the wait.',
    sprout: '#6fbf4a',
    leaf: '#2f7d33',
    fruit: '#ff6a2a',
    fruitShape: 'pepper',
  },
  cloudcorn: {
    id: 'cloudcorn',
    name: 'Cloud Corn',
    seedCost: 5,
    sellPrice: 20,
    growDays: 5,
    blurb: 'Tall stalks, heavy ears.',
    sprout: '#9ad45e',
    leaf: '#5da53a',
    fruit: '#ffd94a',
    fruitShape: 'corn',
  },
  honeysquash: {
    id: 'honeysquash',
    name: 'Honey Squash',
    seedCost: 7,
    sellPrice: 28,
    growDays: 6,
    blurb: 'The season prize. Plant early or not at all.',
    sprout: '#7cc24e',
    leaf: '#3d8b2f',
    fruit: '#ff9f1c',
    fruitShape: 'squash',
  },
};

export const CROP_ORDER = ['glowberry', 'duskturnip', 'emberpepper', 'cloudcorn', 'honeysquash'];

/** The five tool kinds the gardener carries. */
export const TOOLS = {
  trowel: { id: 'trowel', name: 'Trowel', key: '1', hint: 'Till bare grass into a bed' },
  seeds: { id: 'seeds', name: 'Seeds', key: '2', hint: 'Plant the chosen seed in a tilled bed' },
  can: { id: 'can', name: 'Watering Can', key: '3', hint: 'Water a bed so its crop grows tonight' },
  hand: { id: 'hand', name: 'Harvest Hand', key: '4', hint: 'Pick a ripe crop into your basket' },
  net: { id: 'net', name: 'Bug Net', key: '5', hint: 'Sweep aphids off a crop' },
};

export const TOOL_ORDER = ['trowel', 'seeds', 'can', 'hand', 'net'];

/** Weather kinds, with how likely each is on a fresh morning. */
export const WEATHERS = {
  sunny: { id: 'sunny', name: 'Sunny', weight: 46, rain: false, blurb: 'A bright day. Beds dry out tonight.' },
  cloudy: { id: 'cloudy', name: 'Cloudy', weight: 26, rain: false, blurb: 'Soft light. Beds hold their drink.' },
  rain: { id: 'rain', name: 'Rain', weight: 22, rain: true, blurb: 'Rain waters every bed for free.' },
  storm: { id: 'storm', name: 'Storm', weight: 6, rain: true, blurb: 'Heavy rain — and it shakes pests loose.' },
};

/** Season goal: coins to earn from sales before the season ends. */
export const SEASON = {
  name: 'Sunseason',
  length: 14,
  goal: 120,
  startCoins: 20,
  startSeeds: { glowberry: 3, duskturnip: 2, emberpepper: 1, cloudcorn: 1, honeysquash: 0 },
};

export const GRID_COLS = 4;
export const GRID_ROWS = 3;
