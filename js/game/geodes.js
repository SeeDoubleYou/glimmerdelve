import * as THREE from 'three';
import { audio } from '../audio.js';
import { killHero } from './flow.js';
import { slay } from './foes.js';
import { openLink } from './grid.js';
import { game, hero, shake, world } from './state.js';
import { BIOMES, LEVELS } from '../levels.js';
import { paintGlow } from '../render/decor.js';
import { mesh } from '../render/materials.js';
import { starGeo, starMat } from '../render/models.js';
import { puff, spill } from '../render/particles.js';
import { scene } from '../render/stage.js';
import { stamp } from '../render/terrain.js';
import { DIRS, cellIndex, inside, lerp, worldX, worldY } from '../utils.js';

export function updateGeodes(dt) {
  for (const g of world.geodes) {
    if (g.dead) continue;
    const below = g.r + 1,
      clear =
        inside(g.c, below) &&
        world.dug[cellIndex(g.c, below)] &&
        !world.geodes.some(
          (o) => o !== g && !o.dead && o.state !== 'fall' && o.c === g.c && o.r === below,
        );
    if (g.state === 'rest' && clear) {
      g.state = 'wobble';
      g.t = g.quick ? 0.3 : game.easy ? 1.15 : 0.8;
      g.quick = false;
      audio.play('wobble');
    } else if (g.state === 'wobble') {
      if ((g.t -= dt) <= 0) {
        if (clear) {
          g.state = 'fall';
          g.fell = 0;
          g.v = 3;
          audio.play('drop');
        } else g.state = 'rest';
      }
    } else if (g.state === 'push') {
      g.t += dt * 2.6 * (world.live.kind === 'swift' ? 1.4 : 1);
      g.m.userData.s.rotation.z -= dt * 5 * DIRS[g.pd][0];
      stamp(worldX(lerp(g.c, g.nc, Math.min(1, g.t))), worldY(g.r), 0.37);
      if (g.t >= 1) {
        openLink(g.c, g.r, g.pd);
        g.c = g.nc;
        g.state = 'rest';
        g.t = 0;
        g.quick = true;
        game.dirty = true;
        paintGlow();
      }
    } else if (g.state === 'fall') {
      g.v = Math.min(10, g.v + 22 * dt);
      g.y += g.v * dt;
      stamp(worldX(g.c), worldY(g.y), 0.37);
      puff(worldX(g.c), worldY(g.y) + 0.4, 1, '#c9b8a8', { sp: 0.5, size: 0.4, k: 0.3 });
      while (g.y >= g.r + 1) {
        openLink(g.c, g.r, 1);
        g.r++;
        g.fell++;
        game.dirty = true;
        const nr = g.r + 1;
        if (!(
          inside(g.c, nr) &&
          world.dug[cellIndex(g.c, nr)] &&
          !world.geodes.some(
            (o) => o !== g && !o.dead && o.state !== 'fall' && o.c === g.c && o.r === nr,
          )
        )) {
          g.y = g.r;
          land(g);
          break;
        }
      }
      if (g.dead) continue;
      for (const f of [...world.foes])
        if (!f.born && Math.abs(f.x - g.c) < 0.6 && f.y - g.y > -0.25 && f.y - g.y < 0.75) {
          g.hits = (g.hits || 0) + 1;
          slay(f, 500 * g.hits);
        }
      if (
        Math.abs(hero.x - g.c) < 0.55 &&
        hero.y - g.y > -0.2 &&
        hero.y - g.y < 0.72 &&
        game.state === 'play'
      )
        killHero();
    }
  }
  world.geodes = world.geodes.filter((g) => !g.dead);
}

function land(g) {
  const x = worldX(g.c),
    y = worldY(g.r);
  g.hits = 0;
  shake(g.fell > 1 ? 0.3 : 0.14);
  puff(x, y - 0.3, 14, '#c9b8a8', { sp: 2, size: 0.5, k: 0.35 });
  if (g.fell < 2) {
    g.state = 'rest';
    audio.play('thud');
    paintGlow();
    return;
  }
  g.dead = true;
  scene.remove(g.m);
  audio.play('crack');
  spill(x, y, 16, '#9b8a86', 3.4, 0.1);
  puff(x, y, 40, BIOMES[LEVELS[game.level].biome].cr[0], { sp: 4.5, life: 1, k: 1.4 });
  game.ring = { x, y, t: 0 };
  for (const f of world.foes) if (Math.hypot(f.x - g.c, f.y - g.r) < 2.6) f.stun = 1.8; // the chime stuns nearby gloom
  const m = new THREE.Group();
  m.add(mesh(starGeo, starMat));
  scene.add(m);
  world.stars.push({ c: g.c, r: g.r, m, t: 0 });
  paintGlow();
}
