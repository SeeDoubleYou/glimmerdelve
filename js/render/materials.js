import * as THREE from 'three';
import { environment } from './stage.js';

export const std = (color, o = {}) =>
  new THREE.MeshStandardMaterial({
    color,
    roughness: 0.55,
    envMap: environment,
    envMapIntensity: 0.35,
    ...o,
  });

export function rim(mat, color, k = 1, pw = 2.5) {
  // back-lit silhouette
  const u = { value: new THREE.Color(color).multiplyScalar(k) };
  mat.onBeforeCompile = (s) => {
    s.uniforms.rimC = u;
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 rimC;')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>\ntotalEmissiveRadiance+=rimC*pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),${pw.toFixed(1)});`,
      );
  };
  mat.customProgramCacheKey = () => 'rim' + pw;
  return mat;
}
export const mesh = (g, m, x = 0, y = 0, z = 0, s = 1) => {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  typeof s === 'number' ? o.scale.setScalar(s) : o.scale.set(...s);
  return o;
};
export const sphere = new THREE.SphereGeometry(1, 28, 20),
  cone = new THREE.ConeGeometry(1, 1, 18),
  cyl = new THREE.CylinderGeometry(1, 1, 1, 14);
export const basic = (c, k = 1) =>
  new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) });

export function lumpy(detail, amp, seed) {
  const g = new THREE.IcosahedronGeometry(1, detail),
    p = g.attributes.position,
    v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n =
      Math.sin(v.x * 3.1 + seed) * Math.sin(v.y * 3.7 + seed * 2) * Math.sin(v.z * 3.3 - seed) +
      0.4 * Math.sin(v.x * 8 + seed) * Math.sin(v.y * 7) * Math.sin(v.z * 9);
    v.multiplyScalar(1 + n * amp);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}
