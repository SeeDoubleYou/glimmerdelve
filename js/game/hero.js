import { audio } from '../audio.js';
import { shoot } from './bolt.js';
import { advance, geodeAt, linked, openLink, opposite } from './grid.js';
import { input, wanted } from './input.js';
import { game, hero, world } from './state.js';
import { BIOMES, LEVELS } from '../levels.js';
import { puff, spill } from '../render/particles.js';
import { carveLine, stamp } from '../render/terrain.js';
import { DIRS, cellIndex, inside, worldX, worldY } from '../utils.js';

function canGo(d, act) {
  const nc = hero.c + DIRS[d][0],
    nr = hero.r + DIRS[d][1];
  if (!inside(nc, nr) || world.rock[cellIndex(nc, nr)]) return false;
  const g = geodeAt(nc, nr);
  if (!g) return true;
  if ((g.state !== 'rest' && g.state !== 'wobble') || d % 2) return false;
  const pc = nc + DIRS[d][0];
  if (
    !inside(pc, nr) ||
    world.rock[cellIndex(pc, nr)] ||
    geodeAt(pc, nr) ||
    world.gems.some((q) => q.c === pc && q.r === nr)
  )
    return false;
  if (act) {
    g.state = 'push';
    g.nc = pc;
    g.pd = d;
    g.t = 0;
    hero.push = true;
  }
  return true;
}

function chooseHero() {
  hero.push = false;
  const w = wanted();
  if (w >= 0) {
    hero.dir = w;
    if (canGo(w, true)) return w;
    input.heading = -1; // blocked: wait for a new direction
  }
  return -1;
}

export function updateHero(dt) {
  input.bufferTime -= dt;
  const w = wanted();
  if (hero.moving && w === opposite(hero.dir)) {
    [hero.c, hero.r, hero.nc, hero.nr] = [hero.nc, hero.nr, hero.c, hero.r];
    hero.t = 1 - hero.t;
    hero.dir = w;
    hero.back = !hero.back;
  }
  const fresh = hero.moving && !hero.back && !linked(hero.c, hero.r, hero.dir),
    sp = (hero.push ? 2.6 : fresh ? 4.1 : 5.2) * (world.live.kind === 'swift' ? 1.4 : 1);
  advance(hero, sp * dt, chooseHero, null);
  if (hero.moving && !hero.back && !linked(hero.c, hero.r, hero.dir)) {
    stamp(worldX(hero.x), worldY(hero.y), 0.37);
    hero.digT -= dt;
    if (hero.digT < 0) {
      hero.digT = 0.09;
      const B = BIOMES[LEVELS[game.level].biome],
        fx = worldX(hero.x) + DIRS[hero.dir][0] * 0.35,
        fy = worldY(hero.y) - DIRS[hero.dir][1] * 0.35;
      spill(fx, fy, 3, B.a, 1.6, 0.05);
      puff(fx, fy, 2, B.a, { sp: 0.7, life: 0.7, size: 0.5, k: 0.25 });
      audio.play('dig');
    }
    if (hero.t >= 0.5) {
      openLink(hero.c, hero.r, hero.dir);
      carveLine(hero.c, hero.r, hero.nc, hero.nr);
      game.dirty = true;
    }
  }
  // finish carving when a fast step skipped the halfway check
  if (!hero.moving && !world.dug[cellIndex(hero.c, hero.r)]) {
    world.dug[cellIndex(hero.c, hero.r)] = 1;
    openLink(hero.c, hero.r, opposite(hero.dir));
    stamp(worldX(hero.c), worldY(hero.r), 0.37);
    game.dirty = true;
  }
  hero.charge = Math.min(1, hero.charge + dt / (game.easy ? 3.5 : 6));
  if (input.fire && hero.charge >= 1 && !world.bolt) shoot();
  input.fire = false;
}
