import { audio } from '../audio.js';
import { killHero } from './flow.js';
import { advance, geodeAt, linked, openLink, opposite } from './grid.js';
import { gain } from './score.js';
import { game, hero, shake, world } from './state.js';
import { BIOMES, COLS, LEVELS, ROWS } from '../levels.js';
import { makeFoe } from '../render/models.js';
import { puff, spill } from '../render/particles.js';
import { scene } from '../render/stage.js';
import { carveLine, stamp } from '../render/terrain.js';
import { toast } from '../ui.js';
import { DIRS, cellIndex, inside, rand, worldX, worldY } from '../utils.js';

function flood(src, pass) {
  const D = new Int16Array(COLS * ROWS).fill(-1),
    q = [cellIndex(...src)];
  D[q[0]] = 0;
  for (let h = 0; h < q.length; h++) {
    const i = q[h],
      c = i % COLS,
      r = (i / COLS) | 0;
    for (let d = 0; d < 4; d++) {
      const nc = c + DIRS[d][0],
        nr = r + DIRS[d][1];
      if (!inside(nc, nr)) continue;
      const j = cellIndex(nc, nr);
      if (D[j] < 0 && pass(c, r, d, nc, nr)) {
        D[j] = D[i] + 1;
        q.push(j);
      }
    }
  }
  return D;
}

export function refreshPaths() {
  const s = hero.moving && hero.t > 0.5 ? [hero.nc, hero.nr] : [hero.c, hero.r],
    blocked = new Set(
      world.geodes.filter((g) => !g.dead).map((g) => cellIndex(g.c, Math.round(g.y))),
    );
  world.tunnelDist = flood(
    s,
    (c, r, d, nc, nr) => linked(c, r, d) && !blocked.has(cellIndex(nc, nr)),
  );
  world.digDist = flood(
    s,
    (c, r, d, nc, nr) => !world.rock[cellIndex(nc, nr)] && !blocked.has(cellIndex(nc, nr)),
  );
}

function chooseFoe(f) {
  const through = f.type === 'wisp',
    digs = through || f.type === 'borer' || f.stuck > 3,
    D = digs ? world.digDist : world.tunnelDist,
    opts = [];
  for (let d = 0; d < 4; d++) {
    const nc = f.c + DIRS[d][0],
      nr = f.r + DIRS[d][1];
    if (
      !inside(nc, nr) ||
      world.rock[cellIndex(nc, nr)] ||
      (!digs && !linked(f.c, f.r, d)) ||
      (!through && geodeAt(nc, nr))
    )
      continue;
    const v = D[cellIndex(nc, nr)];
    let s = v < 0 ? 40 + rand(9) : v;
    if (world.live.kind === 'flare') s = -s;
    if (d === opposite(f.dir)) s += 1.5;
    if (world.foes.some((o) => o !== f && o.nc === nc && o.nr === nr)) s += 2.5;
    opts.push([s + rand(f.wits), d]);
  }
  if (!opts.length) return -1;
  opts.sort((a, b) => a[0] - b[0]);
  return opts[0][1];
}

export function spawnFoe() {
  const n = game.level,
    p = Math.random();
  let type = 'murk';
  if (n >= 4 && p < 0.22) type = 'wisp';
  else if (n >= 2 && p < 0.5) type = 'borer';
  const m = makeFoe(type);
  scene.add(m);
  const [c, r] = world.riftCell;
  game.spawned++;
  audio.play('spawn');
  puff(worldX(c), worldY(r), 26, '#c05bff', { sp: 2.2, k: 1.3 });
  world.foes.push({
    type,
    m,
    c,
    r,
    nc: c,
    nr: r,
    x: c,
    y: r,
    t: 0,
    moving: false,
    dir: 2,
    born: 0.8,
    stuck: 0,
    face: -1,
    ang: 0,
    ph: rand(6),
    wits: game.easy ? 5 : Math.max(1, 3.4 - n * 0.3),
    v: { murk: 2.9, borer: 2.5, wisp: 1.7 }[type] * (1 + n * 0.045) * (game.easy ? 0.7 : 1),
  });
}

export function updateFoes(dt) {
  if (world.live.kind !== 'frost')
    for (const f of world.foes) {
      if (f.born) {
        f.born = Math.max(0, f.born - dt);
        continue;
      }
      if (f.stun > 0) {
        f.stun -= dt;
        continue;
      }
      f.stuck =
        world.tunnelDist[cellIndex(f.c, f.r)] < 0 ? f.stuck + dt : Math.max(0, f.stuck - dt * 0.5);
      const solid = f.moving && f.type !== 'wisp' && !linked(f.c, f.r, f.dir);
      advance(
        f,
        f.v * dt * (world.live.kind === 'flare' ? 0.62 : 1) * (solid ? 0.6 : 1),
        chooseFoe,
      );
      if (f.moving && f.type !== 'wisp' && !linked(f.c, f.r, f.dir)) {
        stamp(worldX(f.x), worldY(f.y), 0.37);
        if (rand() < dt * 14)
          spill(worldX(f.x), worldY(f.y), 1, BIOMES[LEVELS[game.level].biome].a, 1.2, 0.05);
        if (f.t >= 0.5) {
          openLink(f.c, f.r, f.dir);
          carveLine(f.c, f.r, f.nc, f.nr);
          game.dirty = true;
        }
      }
    }
  for (const f of [...world.foes])
    if (!f.born && Math.hypot(f.x - hero.x, f.y - hero.y) < 0.6) {
      if (world.live.kind === 'flare') {
        game.feast = Math.min(8, (game.feast || 0.5) * 2);
        slay(f, 200 * game.feast);
      } else if (world.live.kind !== 'frost' && !(f.stun > 0)) return killHero();
    }
  if (game.spawned < game.total && world.foes.length < game.max && (game.spawnT -= dt) < 0) {
    spawnFoe();
    game.spawnT = Math.max(2, (game.easy ? 6.5 : 4.6) - game.level * 0.25);
  }
}

export function slay(f, pts) {
  const x = worldX(f.x),
    y = worldY(f.y),
    col = { murk: '#b06bff', borer: '#ff8a5c', wisp: '#8dffe0' }[f.type];
  scene.remove(f.m);
  world.foes.splice(world.foes.indexOf(f), 1);
  game.killed++;
  puff(x, y, 34, col, { sp: 4, life: 0.8, size: 0.22, k: 1.5 });
  audio.play('foe');
  shake(0.12);
  gain(pts, x, y, '#ffe9a8');
  if (game.killed === game.total) {
    toast('Gloom cleared', x, y + 0.6, '#8ff3ff');
    gain(500, x, y);
  }
}
