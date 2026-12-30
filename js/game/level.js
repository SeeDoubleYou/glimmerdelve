import * as THREE from 'three';
import { audio } from '../audio.js';
import { openLink } from './grid.js';
import { game, hero, world } from './state.js';
import { BIOMES, COLS, LEVELS, ROWS } from '../levels.js';
import { decorate, paintGlow } from '../render/decor.js';
import { heroMesh, makeGeode, rift, seamMat } from '../render/models.js';
import { tmpColor } from '../render/scratch.js';
import { hemi, scene } from '../render/stage.js';
import { carveLine, maskData, stamp, uniforms } from '../render/terrain.js';
import { DIRS, cellIndex, inside, rand, worldX, worldY } from '../utils.js';

export function loadLevel(n) {
  const L = LEVELS[n],
    B = BIOMES[L.biome];
  game.level = n;
  for (const g of world.geodes || []) scene.remove(g.m);
  for (const s of world.stars || []) scene.remove(s.m);
  clearActors();
  world.dug = new Uint8Array(COLS * ROWS);
  world.links = new Uint8Array(COLS * ROWS);
  world.rock = new Uint8Array(COLS * ROWS);
  world.gems = [];
  world.geodes = [];
  world.stars = [];
  maskData.fill(0);
  L.map.forEach((row, r) =>
    [...row].forEach((ch, c) => {
      const i = cellIndex(c, r),
        x = worldX(c),
        y = worldY(r);
      if ('_SR'.includes(ch)) world.dug[i] = 1;
      if (ch === 'S') world.startCell = [c, r];
      if (ch === 'R') world.riftCell = [c, r];
      if (ch === '#') {
        world.rock[i] = 1;
        for (const a of [-0.25, 0.25])
          for (const b of [-0.25, 0.25]) stamp(x + a, y + b, 0.3, 1, 1, 0.15);
      }
      if (ch === 'c') {
        world.gems.push({
          c,
          r,
          x,
          y,
          a: rand(-0.25, 0.25),
          ph: rand(6.28),
          col: new THREE.Color(B.cr[(c * 7 + r * 3 + (c > 8 ? 1 : 0)) % 5 < 3 ? 0 : 1]),
        });
        stamp(x, y - 0.02, 0.3, 0.5, 0, 0.13);
      }
      if (ch === 'O') {
        const m = makeGeode();
        scene.add(m);
        world.geodes.push({ c, r, y: r, state: 'rest', t: 0, fell: 0, m });
        stamp(x, y, 0.38, 0.55, 0, 0.1);
      }
    }),
  );
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      if (world.dug[cellIndex(c, r)]) {
        stamp(worldX(c), worldY(r), 0.37);
        for (const d of [0, 1]) {
          const nc = c + DIRS[d][0],
            nr = r + DIRS[d][1];
          if (inside(nc, nr) && world.dug[cellIndex(nc, nr)]) {
            openLink(c, r, d);
            carveLine(c, r, nc, nr);
          }
        }
      }
  stamp(worldX(world.riftCell[0]), worldY(world.riftCell[1]), 0.47);
  rift.position.x = worldX(world.riftCell[0]);
  rift.position.y = worldY(world.riftCell[1]);
  uniforms.cA.value.set(B.a);
  uniforms.cB.value.set(B.b);
  uniforms.cD.value.set(B.deep);
  uniforms.amb.value.set(B.amb);
  hemi.color.set(B.amb).lerp(tmpColor.set('#fff'), 0.3);
  seamMat.color.set(B.cr[0]).multiplyScalar(1.2);
  audio.biome = L.biome;
  decorate(B, n);
  paintGlow();
  game.spawned = 0;
  game.killed = 0;
  game.total = Math.max(3, Math.round(L.foes * (game.easy ? 0.65 : 1)));
  game.max = Math.max(1, L.max - (game.easy ? 1 : 0));
  game.spawnT = 2.5;
  game.powerT = 9;
  game.chain = 0;
  game.chainT = 0;
  game.dirty = true;
  placeHero();
}

export function clearActors() {
  for (const f of world.foes || []) scene.remove(f.m);
  world.foes = [];
  if (world.power) scene.remove(world.power.m);
  world.power = null;
  world.bolt = null;
  world.live = { kind: null, t: 0, max: 1 };
  audio.hot = false;
}

export function placeHero() {
  Object.assign(hero, {
    c: world.startCell[0],
    r: world.startCell[1],
    nc: world.startCell[0],
    nr: world.startCell[1],
    t: 0,
    moving: false,
    dir: 0,
    back: false,
    charge: 1,
    face: 1,
    ang: 0,
    x: world.startCell[0],
    y: world.startCell[1],
    digT: 0,
    dead: 0,
    push: false,
  });
  heroMesh.visible = true;
}
