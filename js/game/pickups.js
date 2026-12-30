import { audio } from '../audio.js';
import { clearLevel } from './flow.js';
import { geodeAt } from './grid.js';
import { POWERS } from './powers.js';
import { gain } from './score.js';
import { game, hero, world } from './state.js';
import { COLS, ROWS } from '../levels.js';
import { paintGlow } from '../render/decor.js';
import { makePower } from '../render/models.js';
import { puff } from '../render/particles.js';
import { scene } from '../render/stage.js';
import { $, pick, worldX, worldY } from '../utils.js';

export function updatePickups(dt) {
  game.chainT -= dt;
  if (game.chainT < 0) game.chain = 0;
  const pull = world.live.kind === 'pull';
  for (let i = world.gems.length; i--;) {
    const g = world.gems[i],
      dx = worldX(hero.x) - g.x,
      dy = worldY(hero.y) - g.y,
      d = Math.hypot(dx, dy);
    if (pull && d < 2.4) {
      const k = Math.min(1, (dt * 7) / d);
      g.x += dx * k;
      g.y += dy * k;
      g.loose = true;
    }
    if (d < 0.52) {
      world.gems.splice(i, 1);
      audio.play('crystal', game.chain);
      puff(g.x, g.y, 14, '#' + g.col.getHexString(), { sp: 2.6, k: 1.5 });
      game.chain++;
      game.chainT = 1.1;
      game.score += 25;
      if (game.chain % 8 === 0) {
        audio.play('chain');
        gain(
          (50 * game.chain) / 2,
          g.x,
          g.y,
          '#ffffff',
          `Chain of ${game.chain}  +${25 * game.chain}`,
        );
      }
      paintGlow();
      if (!world.gems.length) return clearLevel();
    }
  }
  for (let i = world.stars.length; i--;) {
    const s = world.stars[i];
    s.t += dt;
    if (Math.hypot(hero.x - s.c, hero.y - s.r) < 0.55 && s.t > 0.25) {
      scene.remove(s.m);
      world.stars.splice(i, 1);
      gain(500, worldX(s.c), worldY(s.r), '#ffd257');
      puff(worldX(s.c), worldY(s.r), 24, '#ffd257', { sp: 3, k: 1.5 });
      audio.play('chain');
    }
  }
  if (world.live.kind) {
    world.live.t -= dt;
    if (world.live.t <= 0) {
      world.live.kind = null;
      game.feast = 0;
      audio.hot = false;
    }
  }
  if (world.power) {
    world.power.t -= dt;
    if (Math.hypot(hero.x - world.power.c, hero.y - world.power.r) < 0.6) {
      const P = POWERS[world.power.kind];
      world.live = {
        kind: world.power.kind,
        t: P.time * (game.easy ? 1.35 : 1),
        max: P.time * (game.easy ? 1.35 : 1),
      };
      game.feast = 0;
      audio.hot = world.power.kind === 'flare';
      audio.play('power');
      gain(100, worldX(world.power.c), worldY(world.power.r), P.color);
      puff(worldX(world.power.c), worldY(world.power.r), 40, P.color, { sp: 4, k: 1.4 });
      $('power').style.color = P.color;
      $('power').querySelector('span').textContent = P.label;
      scene.remove(world.power.m);
      world.power = null;
    } else if (world.power.t < 0) {
      scene.remove(world.power.m);
      world.power = null;
    }
  } else if ((game.powerT -= dt) < 0) {
    const spots = [];
    for (let i = 0; i < COLS * ROWS; i++)
      if (world.tunnelDist[i] > 4 && !geodeAt(i % COLS, (i / COLS) | 0)) spots.push(i);
    game.powerT = game.easy ? 11 : 15;
    if (spots.length) {
      const i = pick(spots),
        kind = pick(['flare', 'flare', 'frost', 'swift', 'pull']),
        m = makePower(kind);
      scene.add(m);
      world.power = { kind, m, c: i % COLS, r: (i / COLS) | 0, t: 13 };
    }
  }
}
