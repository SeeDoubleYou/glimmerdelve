import { world } from '../game/state.js';
import { COLS, ROWS } from '../levels.js';
import { deco, seamMat } from './models.js';
import { tmpColor, tmpEuler, tmpMatrix, tmpQuat, tmpScale, tmpVec } from './scratch.js';
import { glowCanvas, glowCtx, glowTex } from './terrain.js';
import { worldX, worldY } from '../utils.js';

export function decorate(B, seed) {
  // big crystals growing in the frame around the board
  let s = seed * 97 + 13;
  const rn = () => (s = (s * 16807 + 11) % 2147483647) / 2147483647;
  rn();
  rn();
  const spots = [
    [-1, 3.2],
    [-1, -1],
    [-1, -5.4],
    [1, 1.6],
    [1, -2.6],
    [1, -5.6],
    [0, -6.6],
    [-0.55, -6.7],
    [0.5, -6.6],
    [-1.5, 1.4],
    [1.5, -0.4],
    [-1.55, -3.6],
    [1.55, 4],
  ];
  for (let i = 0; i < 70; i++) {
    const [sx, sy] = spots[i % spots.length],
      spread = ((i / spots.length) | 0) * 0.3,
      x = sx * (COLS / 2 + 1.3) + (rn() - 0.5) * spread * 2,
      y = sy + (rn() - 0.5) * spread * 1.5;
    const k = (3 - ((i / spots.length) | 0) * 0.42) * (0.75 + rn() * 0.4);
    tmpEuler.set(0.6 * rn(), rn() * 2, (rn() - 0.5) * 1.5);
    tmpMatrix.compose(
      tmpVec.set(x, y, 0.05),
      tmpQuat.setFromEuler(tmpEuler),
      tmpScale.setScalar(k),
    );
    deco.setMatrixAt(i, tmpMatrix);
    const col = B.cr[rn() < 0.6 ? 0 : 1];
    deco.setColorAt(i, tmpColor.set(col).multiplyScalar(0.42));
  }
  deco.instanceMatrix.needsUpdate = deco.instanceColor.needsUpdate = true;
}

export function paintGlow() {
  glowCtx.globalCompositeOperation = 'source-over';
  glowCtx.fillStyle = '#000';
  glowCtx.fillRect(0, 0, glowCanvas.width, glowCanvas.height);
  glowCtx.globalCompositeOperation = 'lighter';
  const dot = (x, y, r, col, a) => {
    const px = (x + COLS / 2 + 1) * 10,
      py = (ROWS / 2 + 1 - y) * 10,
      g = glowCtx.createRadialGradient(px, py, 0, px, py, r * 10);
    g.addColorStop(0, col);
    g.addColorStop(1, '#000');
    glowCtx.globalAlpha = a;
    glowCtx.fillStyle = g;
    glowCtx.fillRect(px - r * 10, py - r * 10, r * 20, r * 20);
  };
  for (const g of world.gems) dot(g.x, g.y, 1.25, '#' + g.col.getHexString(), 0.75);
  for (const g of world.geodes)
    if (!g.dead) dot(worldX(g.c), worldY(g.y), 0.8, '#' + seamMat.color.getHexString(), 0.18);
  glowCtx.globalAlpha = 1;
  glowTex.needsUpdate = true;
}
