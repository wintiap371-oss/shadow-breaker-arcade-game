// SHADOW BREAKER — tuning and palette. One place holds every number the
// rest of the game reads, so a balance change never means hunting code.
export const VIEW = { width: 1280, height: 800 };

export const PALETTE = {
  bgDeep: '#0b0620',
  bgMid: '#170a3d',
  grid: 'rgba(56, 189, 248, 0.10)',
  gridBright: 'rgba(56, 189, 248, 0.22)',
  cyan: '#22d3ee',
  cyanBright: '#a5f3fc',
  magenta: '#e879f9',
  pink: '#f472b6',
  red: '#fb4d6d',
  orange: '#fb923c',
  gold: '#facc15',
  violet: '#a78bfa',
  white: '#f8fafc',
};

export const PLAYER = {
  radius: 15,
  speed: 400,
  fireInterval: 0.125,
  rapidFireInterval: 0.07,
  bulletSpeed: 760,
  bulletRadius: 5,
  invulnSeconds: 2.0,
  maxLives: 5,
};

export const COMBAT = {
  comboWindow: 2.5,
  comboMax: 8,
  energyPerKill: 3,
  energyPerOrb: 7,
  energyMax: 100,
  novaDamage: 4,
  orbMagnetRadius: 170,
  orbCollectRadius: 26,
};

// Points per enemy kind. The multiplier is the live combo (x1..x8): killing
// fast while exposed pays, so the scoring system rewards risk, not camping.
export const POINTS = { mite: 100, weaver: 150, chaser: 200, shooter: 250, tank: 500, boss: 2500 };

export const WAVES = {
  bossEvery: 5,
  baseBudget: 10,
  budgetPerWave: 3,
  spawnInterval: 0.42,
  maxConcurrent: 18,
  clearBonusPerWave: 250,
  breatherSeconds: 1.4,
};

export const BOSS = {
  radius: 74,
  baseHp: 200,
  hpPerTier: 50,
  contactDamage: 1,
};

export const STEP = 1 / 60;
