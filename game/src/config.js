// Emberfall — Last Light of the Hollow: tuning constants.
// All gameplay numbers live here so balance can be changed in one place.
export const WORLD = { w: 2400, h: 1800 };
export const VIEW = { w: 1280, h: 720 };
export const DAY_LENGTH = 75; // seconds of daylight
export const NIGHT_LENGTH = 45; // seconds of night
export const PLAYER = {
  speed: 190,
  radius: 16,
  maxHp: 100,
  maxHunger: 100,
  hungerDrain: 100 / 240, // full belly lasts ~4 minutes
  starveDps: 4,
  gatherRange: 64,
  gatherTime: 0.55, // seconds per chop / pick
  attackRange: 72,
  attackDamage: 34,
  attackCooldown: 0.45,
};
export const COSTS = {
  campfire: { wood: 5, stone: 3 },
  wall: { wood: 4, stone: 0 },
  spike: { wood: 3, stone: 2 },
};
export const BUILD = {
  campfire: { hp: 120, light: 260, name: 'Campfire' },
  wall: { hp: 150, light: 0, name: 'Wood Wall' },
  spike: { hp: 80, light: 0, name: 'Spike Trap' },
};
export const WOLF = {
  speed: 118,
  radius: 15,
  hp: 60,
  damage: 9,
  attackCooldown: 0.9,
  fireFear: 190, // wolves will not willingly enter this radius of a lit fire
  meatDrop: 2,
  nightCount: (day) => Math.min(2 + day, 8),
};
export const YIELD = { tree: { wood: 3 }, rock: { stone: 3 }, berry: { berry: 3 } };
export const FOOD = {
  berry: { hunger: 22, hp: 4 },
  meat: { hunger: 38, hp: 12 },
};
export const SCORE = { perDay: 100, perWolf: 25, perBuild: 10 };
export const MEAT_LIFETIME = 60; // seconds before dropped wolf meat spoils
