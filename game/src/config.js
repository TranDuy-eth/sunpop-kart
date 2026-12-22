/**
 * Game configuration, warm candy palette, 7 original racers, physics constants, and seeded PRNG.
 */
export const FIXED_STEP = 1 / 60;
export const TOTAL_LAPS = 3;
export const GRID_SIZE = 7;

export const CAMERA = {
  tiltY: 0.68,
  extrude: 1.05,
  lookAhead: 120,
  baseZoom: 0.86,
  speedZoomDrop: 0.14,
  angleLerp: 0.085,
  posLerp: 0.18,
};

export const PALETTE = {
  skyTop: '#76D1F7',
  skyHorizon: '#FFEBC4',
  waterDeep: '#1E8FB0',
  waterShallow: '#3CC6D6',
  waterFoam: '#E6FCFF',
  grassBase: '#7ED685',
  grassStripe: '#6EC876',
  grassLight: '#A2EB95',
  sandBase: '#F6CC85',
  sandLight: '#FFE2A8',
  sandShade: '#E0AC61',
  roadBase: '#4D4259',
  roadWear: '#5D506B',
  roadEdge: '#FFF4DC',
  curbA: '#FF5D73',
  curbB: '#FFF6E8',
  boardwalk: '#E39A4A',
  boardwalkDark: '#B36D28',
  boardwalkHi: '#FFC578',
  oilCore: '#1D1826',
  oilSheenA: '#7F5AF0',
  oilSheenB: '#2CB67D',
  boostGold: '#FFCA28',
  boostGlow: '#FFF3B0',
  shadow: 'rgba(42, 26, 56, 0.30)',
  uiCream: '#FFF8EB',
  uiInk: '#3A2347',
  uiCoral: '#FF4D6D',
  uiMint: '#2EC4B6',
  uiGold: '#FFB703',
  uiBerry: '#8E54E9',
};

export const SURFACES = {
  road: { drag: 0.992, maxMul: 1.0, grip: 1.0 },
  curb: { drag: 0.990, maxMul: 0.98, grip: 0.92 },
  boardwalk: { drag: 0.992, maxMul: 1.02, grip: 0.96 },
  grass: { drag: 0.958, maxMul: 0.64, grip: 0.72 },
  sand: { drag: 0.946, maxMul: 0.56, grip: 0.62 },
  oil: { drag: 0.975, maxMul: 0.85, grip: 0.14 },
  water: { drag: 0.86, maxMul: 0.38, grip: 0.5 },
};

export const DRIFT = {
  minSpeed: 170,
  tier1: 0.45,
  tier2: 1.05,
  tier3: 1.75,
  boostDur: [0, 0.55, 1.0, 1.45],
  boostPow: [0, 155, 225, 290],
  tierColors: ['#FFF6E8', '#3EE8FF', '#FF9F1C', '#FF4DDE'],
};

export const ITEMS = {
  NONE: 'none',
  BANANA: 'banana',
  ROCKET: 'rocket',
  BOOST: 'boost',
  SHIELD: 'shield',
};

export const ITEM_COLORS = {
  banana: '#FFE047',
  rocket: '#FF5D47',
  boost: '#FF9F1C',
  shield: '#3ED8FF',
};

export const RACERS = [
  { id: 'pip', name: 'Pip', number: 1, color: '#FF4D6D', trim: '#FFF3E4', helmet: '#FFFFFF', visor: '#3A2347', ear: 'bunny', topSpeed: 545, accel: 465, handling: 3.15, driftStat: 1.08, weight: 1.0, tagline: 'Balanced' },
  { id: 'milo', name: 'Milo', number: 2, color: '#FF9F1C', trim: '#FFF6D1', helmet: '#FFE066', visor: '#402614', ear: 'fin', topSpeed: 565, accel: 430, handling: 2.95, driftStat: 0.96, weight: 1.15, tagline: 'Top Speed' },
  { id: 'bree', name: 'Bree', number: 3, color: '#2EC4B6', trim: '#E8FFF9', helmet: '#CBF3F0', visor: '#103D40', ear: 'wings', topSpeed: 535, accel: 475, handling: 3.30, driftStat: 1.16, weight: 0.92, tagline: 'Drift Pro' },
  { id: 'yuzu', name: 'Yuzu', number: 4, color: '#FFD166', trim: '#4D3252', helmet: '#FFF1B8', visor: '#4D3252', ear: 'tuft', topSpeed: 538, accel: 500, handling: 3.18, driftStat: 1.05, weight: 0.90, tagline: 'Quick Burst' },
  { id: 'plum', name: 'Plum', number: 5, color: '#8E54E9', trim: '#F4ECFF', helmet: '#D7B9FF', visor: '#291547', ear: 'crown', topSpeed: 558, accel: 440, handling: 2.88, driftStat: 1.00, weight: 1.28, tagline: 'Heavy' },
  { id: 'sage', name: 'Sage', number: 6, color: '#52B788', trim: '#F0FFE8', helmet: '#B7E4C7', visor: '#1B4332', ear: 'leaf', topSpeed: 540, accel: 470, handling: 3.22, driftStat: 1.10, weight: 0.96, tagline: 'Shortcut' },
  { id: 'coco', name: 'Coco', number: 7, color: '#C96A7D', trim: '#FFEEDB', helmet: '#F6CED8', visor: '#3D1E28', ear: 'cat', topSpeed: 548, accel: 460, handling: 3.10, driftStat: 1.06, weight: 1.05, tagline: 'All-Round' },
];

export const TRACK_NAME = 'Marigold Boardwalk';
export const KART_RADIUS = 24;
export const GRAVITY = 1080;

export function createRandom(seed) {
  let state = (seed >>> 0) || 1;
  return {
    next() {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    range(min, max) {
      return min + (max - min) * this.next();
    },
    pick(list) {
      return list[Math.floor(this.next() * list.length)];
    },
  };
}
