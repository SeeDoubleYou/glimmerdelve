import * as THREE from 'three';
import { POWERS } from '../game/powers.js';
import { game, hero, world } from '../game/state.js';
import { BIOMES, COLS, LEVELS, ROWS } from '../levels.js';
import { boltMesh, crystals, foeMats, heroMesh, rift } from './models.js';
import { PARTICLE_COUNT, chunks, pCol, pGeo, pPos, pSize, particles, rubble } from './particles.js';
import { tmpColor, tmpEuler, tmpMatrix, tmpQuat, tmpScale, tmpVec } from './scratch.js';
import { camera, composer, grade, lampLight } from './stage.js';
import { MAX_LIGHTS, uniforms } from './terrain.js';
import { hud } from '../ui.js';
import { DIRS, clamp, lerp, rand, worldX, worldY } from '../utils.js';

function pose(e, m, dt, tilt = 0.5) {
  const [dx, dy] = DIRS[e.dir];
  if (dx) e.face = dx;
  const want = dy ? ((-dy * Math.PI) / 2) * e.face : 0;
  e.ang += Math.atan2(Math.sin(want - e.ang), Math.cos(want - e.ang)) * Math.min(1, dt * 14);
  e.sx = lerp(e.sx ?? e.face, e.face, Math.min(1, dt * 14));
  m.position.set(worldX(e.x), worldY(e.y), -0.42);
  m.rotation.set(0, 0, e.ang);
  m.userData.body.rotation.y = e.sx > 0 ? -tilt * e.sx : Math.PI + tilt * -e.sx;
  if (Math.abs(e.sx) < 0.95)
    m.userData.body.rotation.y = lerp(Math.PI + tilt, -tilt, (e.sx + 1) / 2);
}
const camPos = new THREE.Vector3(0, 3, 30),
  camAt = new THREE.Vector3(),
  cp = new THREE.Vector3(),
  ca = new THREE.Vector3();

/** Set snap to jump to the target on the next frame instead of easing there. */
export const cameraState = { snap: true };

/** How strongly the Flare power-up burns, 0 to 1. It flickers when nearly spent. */
function flareStrength() {
  const { kind, t } = world.live;
  if (kind !== 'flare') return 0;
  return t < 2 ? 0.5 + 0.5 * Math.abs(Math.sin(game.t * 7)) : 1;
}

function drawHero(dt, flare) {
  const t = game.t;
  const hx = worldX(hero.x),
    hy = worldY(hero.y);
  const idle = game.state === 'title' || game.state === 'paused';
  pose(hero, heroMesh, dt);
  const h = heroMesh.userData,
    run = hero.moving && game.state === 'play';
  hero.walk = (hero.walk || 0) + (run ? dt * 17 : 0);
  for (const l of h.legs) l.rotation.z = run ? Math.sin(hero.walk + l.userData.p) * 0.65 : 0;
  h.body.position.y = run ? Math.abs(Math.sin(hero.walk)) * 0.03 : Math.sin(t * 2.2) * 0.012;
  h.horn.rotation.x += dt * (run ? 18 : 1); // x is the long axis, so the drill spins like a bit
  h.wings.forEach((w, i) => {
    w.rotation.x =
      (i ? 1 : -1) * (0.28 + (world.live.kind === 'swift' ? 0.35 + Math.sin(t * 60) * 0.15 : 0));
  });
  const blink = t % 3.4 < 0.12 ? 0.1 : 1;
  h.eyes.forEach((e) => {
    e.scale.y = blink;
  });
  h.head.rotation.z = idle ? Math.sin(t * 0.9) * 0.15 : 0;
  heroMesh.scale.setScalar(
    1.24 * (game.state === 'dying' ? Math.max(0.01, 1 - hero.dead * 1.9) : 1),
  );
  const lamp =
    (1 + Math.sin(t * 9) * 0.015 + Math.sin(t * 5.3) * 0.02 + flare * 0.55) *
    (game.state === 'dying' ? Math.max(0.12, 1 - hero.dead * 0.8) : 1);
  uniforms.lamp.value = lamp;
  uniforms.hero.value.set(hx, hy, -0.3);
  lampLight.position.set(hx + 0.5, hy + 0.9, 1.7);
  lampLight.intensity = 5 * lamp;
  h.bulb.material.color
    .set(world.live.kind ? POWERS[world.live.kind].color : '#ffb34d')
    .multiplyScalar(0.95 + flare * 0.7 + hero.charge * 0.25);
}

function drawCrystals() {
  const t = game.t;
  world.gems.forEach((g, i) => {
    tmpEuler.set(0.12, Math.sin(t * 0.8 + g.ph) * 0.5, g.a);
    const s = 1.12 + Math.sin(t * 2 + g.ph) * 0.04;
    tmpMatrix.compose(
      tmpVec.set(g.x, g.y, g.loose ? -0.1 : -0.32),
      tmpQuat.setFromEuler(tmpEuler),
      tmpScale.setScalar(s),
    );
    crystals.setMatrixAt(i, tmpMatrix);
    const tw = 1 + Math.max(0, Math.sin(t * 1.7 + g.ph * 3) - 0.92) * 9;
    crystals.setColorAt(i, tmpColor.copy(g.col).multiplyScalar(tw));
  });
  crystals.count = world.gems.length;
  crystals.instanceMatrix.needsUpdate = true;
  if (crystals.instanceColor) crystals.instanceColor.needsUpdate = true;
}

function drawGeodesAndPickups() {
  const t = game.t;
  for (const g of world.geodes) {
    const w = g.state === 'wobble' ? Math.sin(t * 42) * 0.045 : 0;
    g.m.position.set(
      worldX(g.state === 'push' ? lerp(g.c, g.nc, Math.min(1, g.t)) : g.c) + w,
      worldY(g.y),
      -0.38,
    );
    g.m.rotation.z = w * 2;
  }
  for (const s of world.stars) {
    s.m.position.set(worldX(s.c), worldY(s.r) + Math.sin(t * 3) * 0.05, -0.3);
    s.m.rotation.y = t * 2;
    s.m.scale.setScalar(Math.min(1, s.t * 4 + 0.1) * 1.15);
  }
  if (world.power) {
    world.power.m.position.set(
      worldX(world.power.c),
      worldY(world.power.r) + Math.sin(t * 2.6) * 0.05,
      -0.3,
    );
    world.power.m.userData.core.rotation.y = Math.sin(t * 1.8) * 0.7;
    world.power.m.visible = world.power.t > 3 || ((t * 6) | 0) % 2 === 0;
  }
}

function drawFoes(dt) {
  const t = game.t;
  for (const f of world.foes) {
    pose(f, f.m, dt, 0.6);
    const u = f.m.userData,
      froze = world.live.kind === 'frost' || f.stun > 0,
      scared = world.live.kind === 'flare';
    f.anim = (f.anim || f.ph) + (froze ? 0 : dt);
    const a = f.anim,
      sq = Math.sin(a * 11) * 0.06;
    f.m.scale.setScalar((f.born ? Math.max(0.01, 1 - f.born / 0.8) : 1) * 1.2);
    u.body.scale.set(1 + sq, 1 - sq, 1);
    const mat = froze
      ? foeMats.ice
      : scared && !(world.live.t < 2 && ((t * 6) | 0) % 2)
        ? foeMats.scared
        : foeMats[f.type];
    for (const s of u.skin) s.material = mat;
    if (scared) f.m.position.x += Math.sin(t * 50) * 0.015;
    if (f.type === 'murk')
      u.spin.forEach((s, i) => {
        s.position.y = -0.26 + Math.max(0, Math.sin(a * 13 + i * 1.7)) * 0.06;
      });
    else if (f.type === 'borer') {
      u.jaw.rotation.x = a * 7;
      u.spin.forEach((s, i) => {
        s.position.y = -0.03 + Math.sin(a * 9 - i) * 0.025;
      });
    } else {
      u.body.position.y = Math.sin(a * 3) * 0.06;
      u.spin.forEach((s, i) => {
        s.rotation.x = Math.sin(a * 5 + i) * 0.3;
      });
    }
  }
}

function drawBoltAndRift() {
  const t = game.t;
  boltMesh.visible = !!world.bolt;
  if (world.bolt) {
    boltMesh.position.set(worldX(world.bolt.x), worldY(world.bolt.y), -0.35);
    boltMesh.rotation.z = (-world.bolt.dir * Math.PI) / 2;
  }
  rift.rotation.z = -t * 0.5;
  rift.scale.setScalar(1 + Math.sin(t * 2) * 0.05 + (world.foes.some((f) => f.born) ? 0.5 : 0));
  rift.material.uniforms.k.value = game.spawned < game.total ? 1.1 : 0.25;
}

/** Small coloured lights on the terrain. Only the first MAX_LIGHTS are shown. */
function drawLights(dt) {
  const B = BIOMES[LEVELS[game.level].biome];
  const ls = [
    [rift.position.x, rift.position.y, 2.4, '#a03cff', game.spawned < game.total ? 1.3 : 0.3],
  ];
  if (world.bolt) ls.push([worldX(world.bolt.x), worldY(world.bolt.y), 4, '#5fe0ff', 3.2]);
  if (world.power)
    ls.push([
      worldX(world.power.c),
      worldY(world.power.r),
      2.4,
      POWERS[world.power.kind].color,
      1.6,
    ]);
  if (game.ring) {
    game.ring.t += dt;
    if (game.ring.t > 0.7) game.ring = null;
    else ls.push([game.ring.x, game.ring.y, 6, B.cr[0], 5 * (1 - game.ring.t / 0.7)]);
  }
  for (const s of world.stars) ls.push([worldX(s.c), worldY(s.r), 1.8, '#ffc23d', 1.5]);
  for (const f of world.foes)
    ls.push([
      worldX(f.x),
      worldY(f.y),
      1.7,
      { murk: '#a45cff', borer: '#ff7a45', wisp: '#5cffd8' }[f.type],
      0.95,
    ]);
  for (let i = 0; i < MAX_LIGHTS; i++) {
    const l = ls[i];
    if (l) {
      uniforms.L.value[i].set(l[0], l[1], -0.1, l[2]);
      uniforms.LC.value[i].set(l[3]).multiplyScalar(l[4]);
    } else uniforms.LC.value[i].setRGB(0, 0, 0);
  }
}

function drawParticles(dt) {
  const t = game.t;
  const hx = worldX(hero.x),
    hy = worldY(hero.y);
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const p = particles[i];
    let k = 0;
    if (p.mote) {
      p.x += Math.sin(t * 0.3 + p.ph) * dt * 0.12;
      p.y += (Math.cos(t * 0.23 + p.ph) * 0.1 + 0.05) * dt;
      if (p.y > 7) p.y = -7;
      k =
        ((0.25 + 0.75 * Math.sin(t * 0.9 + p.ph) ** 2) * 0.8) /
        (1 + ((p.x - hx) ** 2 + (p.y - hy) ** 2) * 0.1);
      p.r = 1;
      p.g = 0.75;
      p.b = 0.5;
    } else if (p.life > 0) {
      p.life -= dt;
      const f = Math.exp(-dt * 2.6);
      p.vx *= f;
      p.vy = p.vy * f - p.grav * dt;
      p.vz *= f;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      k = clamp((p.life / p.max) * 1.6, 0, 1);
    }
    pPos[i * 3] = p.x || 0;
    pPos[i * 3 + 1] = p.y || 0;
    pPos[i * 3 + 2] = p.z || 0;
    pCol[i * 3] = (p.r || 0) * k;
    pCol[i * 3 + 1] = (p.g || 0) * k;
    pCol[i * 3 + 2] = (p.b || 0) * k;
    pSize[i] = k > 0 ? p.size : 0;
  }
  for (const n in pGeo.attributes) pGeo.attributes[n].needsUpdate = true;
}

function drawRubble(dt) {
  chunks.forEach((c, i) => {
    let s = 0;
    if (c.life > 0) {
      c.life -= dt;
      c.vy -= 9 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.z += c.vz * dt;
      c.a += dt * 8;
      s = c.s * Math.min(1, c.life * 4);
    }
    tmpEuler.set(c.a || 0, (c.a || 0) * 0.7, 0);
    tmpMatrix.compose(
      tmpVec.set(c.x || 0, c.y || 0, c.z || 0),
      tmpQuat.setFromEuler(tmpEuler),
      tmpScale.setScalar(s),
    );
    rubble.setMatrixAt(i, tmpMatrix);
  });
  rubble.instanceMatrix.needsUpdate = true;
}

/** Close portrait on the title screen, full board in play. */
function moveCamera(dt) {
  const t = game.t;
  const hx = worldX(hero.x),
    hy = worldY(hero.y);
  const asp = camera.aspect,
    th = Math.tan((camera.fov * Math.PI) / 360),
    fit = Math.max((ROWS + 2.5) / 2 / th, (COLS + 1.1) / 2 / th / asp);
  if (game.state === 'title') {
    const n = asp < 1;
    ca.set(hx - (n ? 0 : (1.7 * asp) / 1.7), hy + (n ? -1.6 : 0.1), -0.4);
    cp.set(ca.x + 1.1 + Math.sin(t * 0.25) * 0.5, ca.y + 1.3 + Math.sin(t * 0.2) * 0.2, 9.5);
  } else {
    ca.set(hx * 0.045, 0.42 + hy * 0.03, -0.4);
    cp.set(hx * 0.13, fit * 0.15 + hy * 0.05, fit + 0.4);
  }
  const k = cameraState.snap ? 1 : 1 - Math.exp(-dt * 3.2);
  cameraState.snap = false;
  camPos.lerp(cp, k);
  camAt.lerp(ca, k);
  camera.position.copy(camPos);
  if (game.shake > 0)
    camera.position.add(tmpVec.set(rand(-1, 1), rand(-1, 1), 0).multiplyScalar(game.shake * 0.5));
  camera.lookAt(camAt);
}

export function draw(dt) {
  const flare = flareStrength();
  uniforms.time.value = game.t;
  drawHero(dt, flare);
  drawCrystals();
  drawGeodesAndPickups();
  drawFoes(dt);
  drawBoltAndRift();
  drawLights(dt);
  drawParticles(dt);
  drawRubble(dt);
  moveCamera(dt);
  grade.uniforms.t.value = game.t % 10;
  grade.uniforms.hurt.value = game.hurt;
  grade.uniforms.flare.value = flare;
  composer.render(dt);
  hud();
}
