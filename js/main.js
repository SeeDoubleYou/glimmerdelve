import './game/controls.js';
import { offerContinue } from './game/flow.js';
import { loadLevel } from './game/level.js';
import { game } from './game/state.js';
import { update } from './game/update.js';
import { draw } from './render/draw.js';
import { canLowerQuality, lowerQuality, resize } from './render/resize.js';
import { $, lerp } from './utils.js';

const STEP = 1 / 120; // seconds of game time per update
const SLOW_FRAME = 1 / 42; // average frame time that triggers a lower resolution

let last = 0,
  pending = 0,
  averageFrame = 0,
  frames = 0;

function adjustQuality(elapsed) {
  frames++;
  if (elapsed < 0.5) averageFrame = lerp(averageFrame, elapsed, 0.03);
  if (frames > 90 && averageFrame > SLOW_FRAME && canLowerQuality()) {
    lowerQuality();
    frames = 0;
    averageFrame = 0;
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  const elapsed = (now - last) / 1000;
  last = now;
  adjustQuality(elapsed);
  const dt = Math.min(elapsed, 0.1);
  if (game.state === 'paused') return draw(0);
  for (pending += dt; pending >= STEP; pending -= STEP) update(STEP);
  draw(dt);
}

addEventListener('resize', resize);
loadLevel(0);
resize();
offerContinue();
$('fade').style.opacity = 0;

if (location.hash === '#debug') {
  // Tests step the game by hand, so the loop stays off
  window.GD = (await import('./debug.js')).debug;
} else {
  requestAnimationFrame((now) => {
    last = now;
    frame(now);
  });
}
