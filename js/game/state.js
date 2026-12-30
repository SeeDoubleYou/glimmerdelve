import { calm } from '../utils.js';

export const game = {
  state: 'title',
  easy: false,
  level: 0,
  score: 0,
  best: 0,
  lives: 3,
  t: 0,
  shake: 0,
  hurt: 0,
  timer: 0,
};
export const hero = {};

/** Everything that belongs to the level being played. loadLevel() fills it. */
export const world = {
  dug: null, // Uint8Array: 1 where a cell is open
  links: null, // Uint8Array: bit 1 links a cell to its right neighbour, bit 2 to the one below
  rock: null, // Uint8Array: 1 where a cell is basalt
  gems: [],
  geodes: [],
  foes: [],
  stars: [],
  power: null, // power-up waiting to be picked up
  live: { kind: null, t: 0, max: 1 }, // power-up in effect
  bolt: null,
  startCell: null,
  riftCell: null,
  tunnelDist: null, // steps to the hero through open tunnels, -1 if unreachable
  digDist: null, // steps to the hero for creatures that can dig
};

export const shake = (k) => {
  if (!calm) game.shake = Math.max(game.shake, k);
};
