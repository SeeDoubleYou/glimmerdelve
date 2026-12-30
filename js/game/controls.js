import { audio } from '../audio.js';
import { newRun, togglePause, toTitle } from './flow.js';
import { input } from './input.js';
import { game } from './state.js';
import { $ } from '../utils.js';

const KEYS = {
  ArrowRight: 0,
  KeyD: 0,
  ArrowDown: 1,
  KeyS: 1,
  ArrowLeft: 2,
  KeyA: 2,
  ArrowUp: 3,
  KeyW: 3,
};
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code in KEYS && game.state !== 'title') {
    e.preventDefault();
    if (!e.repeat) {
      const d = KEYS[e.code];
      input.held.unshift(d);
      input.buffered = d;
      input.bufferTime = 0.16;
      if (!game.easy) input.heading = d; // easy mode only moves while a key is held
    }
  }
  if (e.repeat) return;
  if (e.code === 'Space' && !['title', 'over', 'win', 'paused'].includes(game.state)) {
    e.preventDefault();
    input.fire = true;
  }
  if (e.code === 'KeyP' || e.code === 'Escape') togglePause();
  if (e.code === 'KeyM') audio.setMuted(!audio.muted);
  if (e.code === 'KeyN') audio.setMusic(!audio.musicOn);
});
addEventListener('keyup', (e) => {
  if (e.code in KEYS) {
    const d = KEYS[e.code];
    for (let i = input.held.length; i--;) if (input.held[i] === d) input.held.splice(i, 1);
    if (!game.easy && input.held.length) input.heading = input.held[0];
  }
});
addEventListener('blur', () => {
  input.held.length = 0;
  if (game.state === 'play') togglePause();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (game.state === 'play') togglePause();
    audio.ctx?.suspend();
  } else audio.ctx?.resume();
});
let touch = null;
$('view').addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'mouse') touch = { x: e.clientX, y: e.clientY, moved: false };
});
addEventListener('pointermove', (e) => {
  if (!touch) return;
  const dx = e.clientX - touch.x,
    dy = e.clientY - touch.y;
  if (Math.hypot(dx, dy) > 22) {
    input.heading = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : dy > 0 ? 1 : 3;
    touch = { x: e.clientX, y: e.clientY, moved: true };
  }
});
addEventListener('pointerup', () => {
  if (touch && !touch.moved) input.fire = true;
  touch = null;
});

$('go').onclick = () => newRun(false);
$('goEasy').onclick = () => newRun(true);
$('pAlt').onclick = toTitle;
$('pMain').onclick = () => (game.state === 'paused' ? togglePause() : newRun(game.easy));
