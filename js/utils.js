import { COLS, ROWS } from './levels.js';

export const DIRS = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
]; // right, down, left, up (rows grow downward)
export const $ = (id) => document.getElementById(id);
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const rand = (a = 1, b) =>
  b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const pick = (a) => a[(Math.random() * a.length) | 0];
export const cellIndex = (c, r) => r * COLS + c;
export const inside = (c, r) => c >= 0 && r >= 0 && c < COLS && r < ROWS;
export const worldX = (c) => c - (COLS - 1) / 2,
  worldY = (r) => (ROWS - 1) / 2 - r; // grid to world
export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
export const store = {
  get(k, d) {
    try {
      return JSON.parse(localStorage.getItem('glimmerdelve.' + k)) ?? d;
    } catch {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem('glimmerdelve.' + k, JSON.stringify(v));
    } catch {
      /* storage unavailable */
    }
  },
};
