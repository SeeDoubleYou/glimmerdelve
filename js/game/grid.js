import { world } from './state.js';
import { DIRS, cellIndex, inside, lerp } from '../utils.js';

export const opposite = (d) => (d + 2) % 4;
const linkBit = (c, r, d) =>
  d === 0
    ? [cellIndex(c, r), 1]
    : d === 1
      ? [cellIndex(c, r), 2]
      : d === 2
        ? [cellIndex(c - 1, r), 1]
        : [cellIndex(c, r - 1), 2];
export const linked = (c, r, d) => {
  if (!inside(c + DIRS[d][0], r + DIRS[d][1])) return false;
  const [i, b] = linkBit(c, r, d);
  return !!(world.links[i] & b);
};

export function openLink(c, r, d) {
  const [i, b] = linkBit(c, r, d),
    nc = c + DIRS[d][0],
    nr = r + DIRS[d][1];
  world.links[i] |= b;
  world.dug[cellIndex(c, r)] = world.dug[cellIndex(nc, nr)] = 1;
}
export const geodeAt = (c, r) =>
  world.geodes.find(
    (g) =>
      !g.dead &&
      ((g.c === c && Math.round(g.y) === r) || (g.state === 'push' && g.nc === c && g.r === r)),
  );

/* Grid mover: progress t between cell (c,r) and (nc,nr) */
export function advance(e, dist, choose, arrive) {
  for (let guard = 0; dist > 0 && guard < 4; guard++) {
    if (!e.moving) {
      const d = choose(e);
      if (d < 0 || d == null) break;
      e.dir = d;
      e.nc = e.c + DIRS[d][0];
      e.nr = e.r + DIRS[d][1];
      e.t = 0;
      e.moving = true;
      e.back = false;
    }
    e.t += dist;
    dist = 0;
    if (e.t >= 1) {
      dist = e.t - 1;
      e.c = e.nc;
      e.r = e.nr;
      e.t = 0;
      e.moving = false;
      arrive && arrive(e);
    }
  }
  e.x = e.moving ? lerp(e.c, e.nc, e.t) : e.c;
  e.y = e.moving ? lerp(e.r, e.nr, e.t) : e.r;
}
