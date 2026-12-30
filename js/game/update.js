import { updateBolt } from './bolt.js';
import { afterDeath, fading, nextLevel } from './flow.js';
import { refreshPaths, updateFoes } from './foes.js';
import { updateGeodes } from './geodes.js';
import { updateHero } from './hero.js';
import { input } from './input.js';
import { updatePickups } from './pickups.js';
import { game, hero } from './state.js';
import { heroMesh } from '../render/models.js';
import { setState, unbanner } from '../ui.js';

export function update(dt) {
  game.t += dt;
  game.hurt = Math.max(0, game.hurt - dt * 1.2);
  game.shake = Math.max(0, game.shake - dt * 1.1);
  if (game.timer > 0) game.timer -= dt;
  if (game.dirty || game.t - (game.pathT || 0) > 0.15) {
    refreshPaths();
    game.dirty = false;
    game.pathT = game.t;
  }
  if (game.state === 'intro') {
    if (game.timer <= 0.35) unbanner();
    if (game.timer <= 0) {
      input.fire = false;
      setState('play');
    }
  } else if (game.state === 'play') {
    updateHero(dt);
    if (game.state === 'play') updateBolt(dt);
    updateGeodes(dt);
    if (game.state === 'play') updateFoes(dt);
    if (game.state === 'play') updatePickups(dt);
  } else if (game.state === 'dying') {
    hero.dead += dt;
    if (hero.dead > 0.5) heroMesh.visible = false;
    if (game.timer <= 0) afterDeath();
  } else if (game.state === 'clear' && game.timer <= 0 && !fading) {
    unbanner();
    nextLevel();
  }
}
