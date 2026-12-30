import * as THREE from 'three';
import { lumpy, std } from './materials.js';
import { tmpColor } from './scratch.js';
import { scene } from './stage.js';
import { rand } from '../utils.js';

export const PARTICLE_COUNT = 900,
  particles = Array.from({ length: PARTICLE_COUNT }, () => ({ life: 0 })),
  pPos = new Float32Array(PARTICLE_COUNT * 3),
  pCol = new Float32Array(PARTICLE_COUNT * 3),
  pSize = new Float32Array(PARTICLE_COUNT);
export const pGeo = new THREE.BufferGeometry();
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
pGeo.setAttribute('size', new THREE.BufferAttribute(pSize, 1));
export const pMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  uniforms: { s: { value: 1 } },
  vertexShader:
    'attribute vec3 color;attribute float size;varying vec3 c;uniform float s;void main(){c=color;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=size*s/-m.z;}',
  fragmentShader:
    'varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;float a=max(0.,1.-d);gl_FragColor=vec4(c*a*a,1.);}',
});
const points = new THREE.Points(pGeo, pMat);
points.frustumCulled = false;
scene.add(points);
let nextParticle = 0;

export function puff(
  x,
  y,
  n,
  color,
  { sp = 2, life = 0.6, size = 0.16, z = -0.2, grav = 0, k = 1 } = {},
) {
  tmpColor.set(color).multiplyScalar(k);
  for (let i = 0; i < n; i++) {
    const p =
        particles[MOTE_COUNT + (nextParticle = (nextParticle + 1) % (PARTICLE_COUNT - MOTE_COUNT))],
      a = rand(6.28),
      s = rand(0.2, 1) * sp;
    Object.assign(p, {
      x,
      y,
      z,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      vz: rand(-0.2, 1) * sp * 0.5,
      life: life * rand(0.5, 1),
      max: life,
      size: size * rand(0.5, 1.3),
      r: tmpColor.r,
      g: tmpColor.g,
      b: tmpColor.b,
      grav,
    });
  }
}
const MOTE_COUNT = 110;
for (let i = 0; i < MOTE_COUNT; i++)
  Object.assign(particles[i], {
    mote: true,
    x: rand(-10, 10),
    y: rand(-6.5, 6.5),
    z: rand(0.2, 3),
    ph: rand(9),
    size: rand(0.03, 0.09),
  });
export const RUBBLE_COUNT = 110,
  rubble = new THREE.InstancedMesh(
    lumpy(0, 0.2, 3),
    std('#ffffff', { roughness: 0.9, flatShading: true }),
    RUBBLE_COUNT,
  );
rubble.frustumCulled = false;
scene.add(rubble);
export const chunks = Array.from({ length: RUBBLE_COUNT }, () => ({ life: 0 }));
let nextChunk = 0;

for (let i = 0; i < RUBBLE_COUNT; i++) rubble.setColorAt(i, tmpColor.set('#fff'));

export function spill(x, y, n, color, sp = 2, size = 0.06) {
  for (let i = 0; i < n; i++) {
    const k = (nextChunk = (nextChunk + 1) % RUBBLE_COUNT);
    Object.assign(chunks[k], {
      x: x + rand(-0.2, 0.2),
      y: y + rand(-0.2, 0.2),
      z: rand(-0.4, 0.1),
      vx: rand(-1, 1) * sp,
      vy: rand(-0.2, 1) * sp,
      vz: rand(0.2, 1) * sp * 0.7,
      life: rand(0.5, 0.9),
      a: rand(6),
      s: size * rand(0.6, 1.6),
    });
    rubble.setColorAt(k, tmpColor.set(color).multiplyScalar(rand(0.8, 1.3)));
  }
  rubble.instanceColor.needsUpdate = true;
}
