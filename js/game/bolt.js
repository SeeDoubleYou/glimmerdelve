import { audio } from '../audio.js';
import { slay } from './foes.js';
import { advance, geodeAt, linked } from './grid.js';
import { hero, world } from './state.js';
import { puff } from '../render/particles.js';
import { DIRS, worldX, worldY } from '../utils.js';

export function shoot() {
  hero.charge = 0;
  audio.play('bolt');
  world.bolt = {
    c: hero.c,
    r: hero.r,
    nc: hero.nc,
    nr: hero.nr,
    t: hero.t,
    moving: hero.moving,
    dir: hero.dir,
    x: hero.x,
    y: hero.y,
  };
  if (hero.moving && !linked(hero.c, hero.r, hero.dir)) endBolt();
}

function endBolt(hit) {
  puff(worldX(world.bolt.x), worldY(world.bolt.y), 18, '#7fe9ff', { sp: 3, k: 1.6 });
  if (!hit) audio.play('fizz');
  world.bolt = null;
}

export function updateBolt(dt) {
  if (!world.bolt) return;
  let stop = false;
  const d = world.bolt.dir;
  advance(world.bolt, 13 * dt, (b) => {
    if (linked(b.c, b.r, d) && !geodeAt(b.c + DIRS[d][0], b.r + DIRS[d][1])) return d;
    stop = true;
    return -1;
  });
  puff(worldX(world.bolt.x), worldY(world.bolt.y), 2, '#55d5ff', {
    sp: 0.5,
    life: 0.35,
    size: 0.2,
  });
  const f = world.foes.find(
    (f) => !f.born && Math.hypot(f.x - world.bolt.x, f.y - world.bolt.y) < 0.62,
  );
  if (f) {
    slay(f, 250);
    endBolt(true);
  } else if (stop) endBolt();
}
