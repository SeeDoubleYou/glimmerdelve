import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { POWERS } from '../game/powers.js';
import { basic, cone, cyl, lumpy, mesh, rim, sphere, std } from './materials.js';
import { environment, scene } from './stage.js';
import { uniforms } from './terrain.js';
import { rand } from '../utils.js';

function prism(r, h, x, y, z, rx, rz) {
  const b = new THREE.CylinderGeometry(r, r * 0.78, h, 6).toNonIndexed(),
    t = new THREE.ConeGeometry(r, r * 1.5, 6).toNonIndexed();
  b.translate(0, h / 2, 0);
  t.translate(0, h + r * 0.75, 0);
  const g = mergeGeometries([b, t]);
  g.deleteAttribute('uv');
  g.rotateX(rx);
  g.rotateZ(rz);
  g.translate(x, y, z);
  g.computeVertexNormals();
  return g;
}
const clusterGeo = mergeGeometries([
  prism(0.105, 0.3, 0, -0.27, 0, 0.05, 0),
  prism(0.075, 0.2, 0.1, -0.25, 0.05, 0.25, -0.55),
  prism(0.07, 0.17, -0.1, -0.25, 0.05, 0.3, 0.6),
  prism(0.055, 0.12, 0.02, -0.26, 0.12, 0.8, 0.1),
]);
const crystalMat = new THREE.MeshStandardMaterial({
  roughness: 0.16,
  metalness: 0.1,
  envMap: environment,
  envMapIntensity: 0.55,
  flatShading: true,
});
crystalMat.onBeforeCompile = (s) => {
  s.fragmentShader = s.fragmentShader.replace(
    '#include <emissivemap_fragment>',
    '#include <emissivemap_fragment>\nfloat cf=1.-abs(dot(normal,normalize(vViewPosition)));totalEmissiveRadiance+=vColor.rgb*vColor.rgb*(.35+1.3*pow(cf,1.6));',
  );
};
export const crystals = new THREE.InstancedMesh(clusterGeo, crystalMat, 120);
crystals.frustumCulled = false;
scene.add(crystals);
export const deco = new THREE.InstancedMesh(clusterGeo, crystalMat, 70);
deco.frustumCulled = false;
scene.add(deco);

function makeHero() {
  // Wick: a brass-shelled beetle carrying its own lamp
  const g = new THREE.Group(),
    body = new THREE.Group();
  g.add(body);
  const brass = rim(
      std('#a8501c', { metalness: 0.6, roughness: 0.32, envMapIntensity: 0.8 }),
      '#ffcf8a',
      0.35,
    ),
    dark = std('#3a2430', { roughness: 0.45 }),
    cream = std('#d9a878', { roughness: 0.55 });
  const bulb = mesh(
    sphere,
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb34d').multiplyScalar(1.9) }),
    -0.14,
    -0.03,
    0,
    [0.215, 0.2, 0.2],
  );
  body.add(bulb);
  const cage = new THREE.TorusGeometry(0.215, 0.017, 8, 28);
  for (const a of [0.2, 1.25, 2.3]) {
    const t = mesh(cage, brass, -0.14, -0.03, 0);
    t.rotation.y = a;
    body.add(t);
  }
  const shell = new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, 1.15);
  const wings = [-1, 1].map((s) => {
    const w = mesh(shell, brass, -0.12, 0.0, s * 0.025, [0.29, 0.29, 0.25]);
    w.rotation.set(s * 0.28, 0, 0.22);
    body.add(w);
    return w;
  });
  body.add(mesh(sphere, dark, 0.1, -0.02, 0, [0.12, 0.16, 0.16]));
  const head = new THREE.Group();
  head.position.set(0.21, 0.03, 0);
  body.add(head);
  head.add(mesh(sphere, cream, 0, 0, 0, [0.155, 0.15, 0.16]));
  const eyes = [-1, 1].map((s) => {
    const e = new THREE.Group();
    e.position.set(0.075, 0.045, s * 0.1);
    e.add(
      mesh(sphere, std('#ffffff', { roughness: 0.15 }), 0, 0, 0, 0.066),
      mesh(sphere, basic('#160a18'), 0.034, 0, s * 0.022, 0.042),
      mesh(sphere, basic('#ffffff', 1.5), 0.062, 0.022, s * 0.035, 0.012),
    );
    head.add(e);
    return e;
  });
  const horn = new THREE.Group();
  horn.position.set(0.15, -0.05, 0);
  horn.rotation.z = -Math.PI / 2;
  const steel = std('#8f97a8', { metalness: 0.7, roughness: 0.35, envMapIntensity: 0.8 });
  const c1 = mesh(cone, steel, 0, 0.1, 0, [0.075, 0.22, 0.075]);
  horn.add(c1);
  for (let i = 0; i < 4; i++) {
    const t = mesh(
      new THREE.TorusGeometry(0.066 - i * 0.015, 0.011, 6, 14),
      brass,
      0,
      0.02 + i * 0.045,
      0,
    );
    t.rotation.set(Math.PI / 2 + 0.3, 0, 0);
    horn.add(t);
  }
  head.add(horn);
  for (const s of [-1, 1]) {
    const a = mesh(cyl, dark, -0.0, 0.19, s * 0.07, [0.01, 0.15, 0.01]);
    a.rotation.set(s * 0.4, 0, -0.35);
    head.add(a, mesh(sphere, basic('#8ff3ff', 1.5), 0.03, 0.265, s * 0.1, 0.024));
  }
  const legs = [];
  for (const s of [-1, 1])
    for (let i = 0; i < 3; i++) {
      const l = new THREE.Group();
      l.position.set(-0.18 + i * 0.15, -0.14, s * 0.11);
      l.add(
        mesh(cyl, dark, 0, -0.075, 0, [0.022, 0.15, 0.022]),
        mesh(sphere, dark, 0.015, -0.15, 0, [0.04, 0.025, 0.035]),
      );
      l.userData.p = i * 2.1 + (s > 0 ? Math.PI : 0);
      body.add(l);
      legs.push(l);
    }
  g.userData = { body, bulb, wings, eyes, horn, legs, head };
  return g;
}
export const foeMats = {
  murk: rim(std('#3b1f52', { roughness: 0.4 }), '#b06bff', 1.3, 2),
  borer: rim(std('#7a2f3a', { roughness: 0.45 }), '#ff8a5c', 0.8, 2),
  wisp: rim(
    new THREE.MeshStandardMaterial({
      color: '#2c7a72',
      transparent: true,
      opacity: 0.62,
      roughness: 0.3,
    }),
    '#8dffe0',
    1.6,
    1.5,
  ),
  scared: rim(std('#7d93c9', { roughness: 0.4 }), '#ffffff', 0.9, 2),
  ice: rim(std('#a9e6ff', { roughness: 0.08, envMapIntensity: 1.4 }), '#e8fbff', 1.1, 1.5),
};
const blobGeo = lumpy(4, 0.1, 1.7),
  segGeo = lumpy(3, 0.05, 4.1);
const eyeMat = {
    murk: basic('#ffe36b', 1.7),
    borer: basic('#ffd9a0', 1.5),
    wisp: basic('#ffffff', 1.8),
  },
  pupil = basic('#120616');

export function makeFoe(type) {
  const g = new THREE.Group(),
    body = new THREE.Group(),
    skin = [],
    spin = [];
  g.add(body);
  const add = (geo, x, y, z, s, parent = body) => {
    const m = mesh(geo, foeMats[type], x, y, z, s);
    parent.add(m);
    skin.push(m);
    return m;
  };
  const eye = (x, y, z, s) => {
    body.add(
      mesh(sphere, eyeMat[type], x, y, z, [s * 0.7, s, s]),
      mesh(sphere, pupil, x + s * 0.55, y, z + 0.012, [s * 0.35, s * 0.6, s * 0.4]),
    );
  };
  if (type === 'murk') {
    // ink-drop with one crest and two uneven eyes
    add(blobGeo, 0, -0.02, 0, [0.31, 0.29, 0.28]);
    const crest = add(cone, -0.1, 0.27, 0, [0.13, 0.3, 0.11]);
    crest.rotation.z = 0.7;
    for (let i = 0; i < 4; i++)
      spin.push(add(sphere, -0.2 + i * 0.13, -0.26, i % 2 ? 0.1 : -0.06, [0.075, 0.09, 0.075]));
    eye(0.2, 0.07, 0.16, 0.085);
    eye(0.24, 0.03, -0.1, 0.065);
    eye(0.09, 0.1, 0.25, 0.055);
  } else if (type === 'borer') {
    // armoured grub with a rosette of teeth
    for (let i = 0; i < 4; i++)
      spin.push(add(segGeo, 0.1 - i * 0.14, -0.03, 0, [0.14, 0.27 - i * 0.035, 0.25 - i * 0.03]));
    const jaw = new THREE.Group();
    jaw.position.set(0.23, -0.04, 0);
    body.add(jaw);
    g.userData.jaw = jaw;
    const bone = std('#f1dcc0', { roughness: 0.35 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2,
        t = mesh(cone, bone, 0.07, Math.cos(a) * 0.13, Math.sin(a) * 0.13, [0.045, 0.2, 0.045]);
      t.rotation.z = -Math.PI / 2;
      jaw.add(t);
    }
    eye(0.12, 0.2, 0.12, 0.07);
    eye(0.12, 0.2, -0.1, 0.07);
  } else {
    // drifting lamp-thief with ribbon tails
    add(sphere, 0.04, 0.06, 0, [0.23, 0.25, 0.22]);
    for (let i = 0; i < 3; i++) {
      const t = add(cone, -0.1 - i * 0.02, -0.18, (i - 1) * 0.12, [0.07, 0.36, 0.05]);
      t.rotation.z = Math.PI + 0.5;
      spin.push(t);
    }
    eye(0.19, 0.1, 0.12, 0.06);
    eye(0.2, 0.1, -0.08, 0.06);
  }
  Object.assign(g.userData, { body, skin, spin });
  return g;
}
const rockGeo = lumpy(3, 0.13, 2.4),
  rockMat = std('#9b8a86', { roughness: 0.85, envMapIntensity: 0.2, flatShading: true });
export const seamMat = basic('#7fe9ff', 1.3);

export function makeGeode() {
  const g = new THREE.Group(),
    s = new THREE.Group();
  s.add(mesh(rockGeo, rockMat, 0, 0, 0, [0.41, 0.39, 0.36]));
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * 6.28,
      k = mesh(
        new THREE.OctahedronGeometry(0.055),
        seamMat,
        Math.cos(a) * 0.2 * (1 + (i % 2) * 0.5),
        Math.sin(a) * 0.17,
        0.3 - (i % 2) * 0.05,
      );
    k.scale.set(0.7, 1.5, 0.7);
    k.rotation.set(rand(2), rand(2), a);
    s.add(k);
  }
  s.rotation.z = rand(6);
  g.add(s);
  g.userData.s = s;
  return g;
}
export const starGeo = mergeGeometries([
  new THREE.OctahedronGeometry(0.17),
  new THREE.OctahedronGeometry(0.17).rotateZ(0.78).scale(0.8, 0.8, 1.3),
  new THREE.OctahedronGeometry(0.12).scale(2, 0.5, 0.5),
  new THREE.OctahedronGeometry(0.12).scale(0.5, 2, 0.5),
]);
export const starMat = rim(
  std('#ffd257', {
    metalness: 0.4,
    roughness: 0.2,
    emissive: '#c26a00',
    emissiveIntensity: 0.8,
    flatShading: true,
  }),
  '#fff0b0',
  1,
  2,
);

export function makePower(kind) {
  const col = POWERS[kind].color,
    g = new THREE.Group(),
    core = new THREE.Group(),
    m = basic(col, 1.5);
  g.add(core);
  if (kind === 'flare') {
    core.add(mesh(sphere, m, 0, 0, 0, 0.1));
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4,
        r = mesh(cone, m, Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0, [0.03, 0.1, 0.03]);
      r.rotation.z = a - Math.PI / 2;
      core.add(r);
    }
  } else if (kind === 'frost')
    for (let i = 0; i < 3; i++) {
      const b = mesh(cyl, m, 0, 0, 0, [0.022, 0.4, 0.022]);
      b.rotation.z = (i * Math.PI) / 3;
      core.add(b);
    }
  else if (kind === 'swift')
    for (let i = 0; i < 2; i++)
      for (const s of [-1, 1]) {
        const b = mesh(cyl, m, -0.07 + i * 0.13, s * 0.065, 0, [0.028, 0.2, 0.028]);
        b.rotation.z = s * 0.75;
        core.add(b);
      }
  else {
    core.add(
      mesh(new THREE.TorusGeometry(0.12, 0.04, 10, 20, Math.PI), m, 0, -0.02, 0),
      mesh(cyl, m, -0.12, -0.08, 0, [0.04, 0.12, 0.04]),
      mesh(cyl, m, 0.12, -0.08, 0, [0.04, 0.12, 0.04]),
    );
  }
  const glass = new THREE.MeshStandardMaterial({
    color: col,
    transparent: true,
    opacity: 0.16,
    roughness: 0.05,
    envMap: environment,
    envMapIntensity: 1.5,
    depthWrite: false,
  });
  g.add(mesh(sphere, rim(glass, col, 0.9, 2), 0, 0, 0, 0.29));
  g.userData.core = core;
  return g;
}
export const rift = new THREE.Mesh(
  new THREE.PlaneGeometry(1.5, 1.5),
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { t: uniforms.time, k: { value: 1 } },
    vertexShader:
      'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float t,k;varying vec2 v;void main(){float r=length(v),a=atan(v.y,v.x);float s=.5+.5*sin(a*3.+r*13.-t*4.);float ring=smoothstep(.75,.45,r)*smoothstep(.05,.4,r);
    gl_FragColor=vec4((mix(vec3(.45,.1,.9),vec3(1.,.35,.75),s)*ring*(s*.9+.25))*k,1.);}`,
  }),
);
rift.position.z = -0.45;
scene.add(rift);
export const boltMesh = new THREE.Group();
boltMesh.add(
  mesh(sphere, basic('#a8f6ff', 3), 0, 0, 0, [0.2, 0.09, 0.09]),
  mesh(
    sphere,
    new THREE.MeshBasicMaterial({
      color: '#4fd8ff',
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
    -0.08,
    0,
    0,
    [0.4, 0.16, 0.16],
  ),
);
boltMesh.visible = false;
scene.add(boltMesh);
export const heroMesh = makeHero();
scene.add(heroMesh);
