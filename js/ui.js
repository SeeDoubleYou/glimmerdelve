import { game, hero, world } from './game/state.js';
import { LEVELS } from './levels.js';
import { tmpVec } from './render/scratch.js';
import { camera } from './render/stage.js';
import { $ } from './utils.js';

export function toast(text, x, y, col = '#fff3df') {
  tmpVec.set(x, y, 0).project(camera);
  const s = document.createElement('span');
  s.textContent = text;
  s.style.cssText = `left:${(tmpVec.x + 1) * 50}%;top:${(1 - tmpVec.y) * 50}%;color:${col}`;
  $('pops').append(s);
  setTimeout(() => s.remove(), 1000);
}

export function setState(s, t = 0) {
  game.state = s;
  game.timer = t;
  $('hud').hidden = s === 'title';
  $('title').hidden = s !== 'title';
  if (s === 'title') $('power').hidden = true;
  $('panel').hidden = !['paused', 'over', 'win'].includes(s);
}

export function banner(a, b) {
  const e = $('banner');
  e.children[0].textContent = a;
  e.children[1].textContent = b;
  e.classList.add('on');
}
export const unbanner = () => $('banner').classList.remove('on');

const seen = {};
/** Touch the page only when a value has changed. */
const put = (k, v, f) => {
  if (seen[k] !== v) {
    seen[k] = v;
    f(v);
  }
};

export function hud() {
  if (game.state === 'title') return;
  put('score', game.score, (v) => {
    $('score').textContent = v.toLocaleString('en');
  });
  put('best', Math.max(game.score, game.best), (v) => {
    $('best').textContent = 'Best ' + v.toLocaleString('en');
  });
  put('lives', game.lives, (v) => {
    $('lives').innerHTML = '<i></i>'.repeat(Math.max(0, v));
  });
  put('level', game.level, (v) => {
    $('levelName').textContent = LEVELS[v].name;
  });
  put('charge', Math.round(hero.charge * 50) / 50, (v) => $('bolt').style.setProperty('--c', v));
  $('power').hidden = !world.live.kind;
  if (world.live.kind)
    $('power').querySelector('b').style.transform = `scaleX(${world.live.t / world.live.max})`;
}
