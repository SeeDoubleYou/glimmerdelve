import * as flow from './game/flow.js';
import { spawnFoe } from './game/foes.js';
import { input } from './game/input.js';
import { loadLevel } from './game/level.js';
import { game, hero, world } from './game/state.js';
import { update } from './game/update.js';
import { LEVELS } from './levels.js';
import { draw } from './render/draw.js';
import { setState } from './ui.js';

/** Exposed as window.GD when the page is opened with #debug. */
export const debug = {
  LEVELS,
  game,
  hero,
  world,
  input,
  update,
  draw,
  loadLevel,
  setState,
  spawnFoe,
  flow,
};
