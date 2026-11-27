// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720, groundY: 664 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The turkey: a fixed screen x; the world scrolls past it. */
export const TURKEY = {
  x: 220,
  width: 64,
  height: 56,
  slideHeight: 26,
  jumpVelocity: -900,
  gravity: 2000,
  invulnerable: 1.8,
};

/** The farmer: gap is the pixels between him and the turkey. A hit closes it; clean running opens it. */
export const FARMER = {
  startGap: 190,
  maxGap: 230,
  hitGain: 48,
  recoverPerSecond: 10,
  width: 58,
  height: 92,
};

export const LIVES = 3;

/** Metres of farm to cross before the forest gate: reaching it is the escape. */
export const ESCAPE_DISTANCE = 1500;
/** Pixels the turkey covers per metre. */
export const PX_PER_METRE = 40;

/** Run speed in pixels per second: starts gentle, grows with distance, caps at the top. */
export const SPEED = { start: 330, perMetre: 0.13, max: 540 };

/**
 * Obstacles. `move` is how the turkey clears it: jump over it, or slide under the blade.
 * height is measured up from the ground; width along it.
 */
export const OBSTACLES = {
  oven: { width: 96, height: 112, move: 'jump', dodgePoints: 5 },
  fence: { width: 64, height: 62, move: 'jump', dodgePoints: 3 },
  hay: { width: 118, height: 72, move: 'jump', dodgePoints: 3 },
  pumpkin: { width: 58, height: 42, move: 'jump', dodgePoints: 2 },
  knife: { width: 78, height: 30, bladeTop: 54, move: 'slide', dodgePoints: 5 },
};

export const PICKUPS = {
  corn: { size: 15, points: 10 },
  pie: { size: 17, points: 25 },
  feather: { size: 16, points: 50 },
};

/** Spawn pacing: gaps shrink and patterns get busier as the run goes on. */
export const SPAWN = {
  firstGapPx: 620,
  minGapPx: 340,
  maxGapPx: 640,
  gapShrinkPerMetre: 0.12,
  doubleChance: 0.22,
  cornLineChance: 0.55,
  pieChance: 0.1,
  featherChance: 0.06,
};

/** How many obstacles and pickups can exist at once; pools are allocated once, at boot. */
export const POOL_SIZE = 48;

export const PALETTE = {
  skyTop: '#ffb347',
  skyMid: '#ff8f5e',
  skyLow: '#f7c873',
  sun: '#fff3c4',
  cloud: '#ffe9c9',
  hillFar: '#c98a4b',
  hillNear: '#a86a35',
  barn: '#a63d2f',
  barnRoof: '#7c2d22',
  silo: '#c8ccd2',
  ground: '#8a5a2b',
  grass: '#5e8c3a',
  grassDark: '#4a7029',
  fence: '#6e4a22',
  tree: '#3f6d2a',
  treeDark: '#2f5220',
  turkeyBody: '#8a5230',
  turkeyDark: '#6e3f22',
  tail: ['#a0522d', '#d2691e', '#e8a33c', '#c96a3b'],
  head: '#e8e0d0',
  wattle: '#e5534b',
  beak: '#f2a541',
  farmerShirt: '#c94f38',
  farmerPants: '#3a5a8c',
  farmerHat: '#e8c96a',
  farmerSkin: '#e8b98a',
  oven: '#2b2b30',
  ovenGlow: '#ff7a1a',
  knifeBlade: '#d7dde6',
  knifeHandle: '#5a3a1e',
  corn: '#f2c94c',
  pie: '#e88ca0',
  feather: '#ffd94a',
  panel: 'rgba(43, 24, 8, 0.72)',
  panelEdge: '#e8a33c',
  text: '#fff6e6',
  muted: '#f2d8a7',
  danger: '#ff5340',
  good: '#7ee081',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'gobble-run.best';
