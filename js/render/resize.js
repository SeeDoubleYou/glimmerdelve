import { game } from '../game/state.js';
import { cameraState } from './draw.js';
import { pMat } from './particles.js';
import { camera, composer, grade, renderer } from './stage.js';

/** Upper limit for the pixel ratio. It only goes down, when the game runs slowly. */
let quality = 1.75;
const MIN_QUALITY = 0.6;

export function resize() {
  const w = innerWidth,
    h = innerHeight;
  if (!w || !h) return;
  const pr = Math.min(devicePixelRatio || 1, quality);
  renderer.setPixelRatio(pr);
  renderer.setSize(w, h, false);
  composer.setPixelRatio(pr);
  composer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  pMat.uniforms.s.value = (h * pr) / (2 * Math.tan((camera.fov * Math.PI) / 360));
  grade.uniforms.asp.value = w / h;
  cameraState.snap = game.state === 'title';
}

export const canLowerQuality = () => quality > MIN_QUALITY;

export function lowerQuality() {
  quality = Math.max(MIN_QUALITY, Math.min(quality, devicePixelRatio || 1) * 0.8);
  resize();
}
