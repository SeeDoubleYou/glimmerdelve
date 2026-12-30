import { audio } from '../audio.js';
import { input } from './input.js';
import { clearActors, loadLevel, placeHero } from './level.js';
import { gain } from './score.js';
import { game, hero, shake, world } from './state.js';
import { LEVELS } from '../levels.js';
import { puff } from '../render/particles.js';
import { scene } from '../render/stage.js';
import { banner, setState, unbanner } from '../ui.js';
import { $, store, worldX, worldY } from '../utils.js';

/** True while the screen fades to black between levels. */
export let fading = false;

function fadeTo(fn) {
  if (fading) return;
  fading = true;
  $('fade').style.opacity = 1;
  setTimeout(() => {
    fn();
    $('fade').style.opacity = 0;
    fading = false;
  }, 520);
}

export function intro(first) {
  input.heading = -1;
  setState('intro', first ? 1.9 : 1.1);
  banner(
    first ? LEVELS[game.level].name : 'Try again',
    first
      ? `Level ${game.level + 1} of ${LEVELS.length}`
      : game.lives === 1
        ? 'Last light'
        : `${game.lives} lights left`,
  );
}

export function newRun(easy, from) {
  audio.start();
  document.activeElement?.blur();
  fadeTo(() => {
    game.easy = easy;
    game.score = from?.score || 0;
    game.lives = from?.lives || (easy ? 5 : 3);
    game.best = store.get(bestKey(), 0);
    loadLevel(from?.level || 0);
    saveRun();
    intro(true);
  });
}
const bestKey = () => (game.easy ? 'bestEasy' : 'best');
const saveRun = () =>
  store.set('run', { level: game.level, score: game.score, lives: game.lives, easy: game.easy });

export function clearLevel() {
  gain(1000);
  setState('clear', 2.3);
  audio.play('clear');
  audio.hot = false;
  unbanner();
  banner('Every crystal found', game.killed === game.total ? '+1000, gloom cleared too' : '+1000');
  for (const f of world.foes) {
    puff(worldX(f.x), worldY(f.y), 24, '#b06bff', { sp: 3 });
    scene.remove(f.m);
  }
  world.foes = [];
  world.bolt = null;
  for (let i = 0; i < 6; i++)
    puff(worldX(hero.x), worldY(hero.y), 20, i % 2 ? '#ffd257' : '#8ff3ff', {
      sp: 2 + i,
      life: 1.6,
      k: 1.5,
    });
}

export function nextLevel() {
  if (game.level + 1 < LEVELS.length)
    fadeTo(() => {
      loadLevel(game.level + 1);
      saveRun();
      intro(true);
    });
  else finish(true);
}

export function killHero() {
  if (game.state !== 'play') return;
  setState('dying', 1.9);
  audio.play('die');
  audio.hot = false;
  shake(0.4);
  game.hurt = 1;
  puff(worldX(hero.x), worldY(hero.y), 60, '#ffb454', { sp: 4, life: 1.2, k: 1.6 });
}

export function afterDeath() {
  game.lives--;
  if (game.lives <= 0) return finish(false);
  game.spawned -= world.foes.length;
  clearActors();
  placeHero();
  game.dirty = true;
  game.spawnT = 2.5;
  game.powerT = 8;
  game.chain = 0;
  intro(false);
}

function finish(won) {
  unbanner();
  const k = bestKey(),
    old = store.get(k, 0),
    rec = game.score > old;
  if (rec) store.set(k, game.score);
  store.set('run', null);
  audio.play(won ? 'clear' : 'over');
  setState(won ? 'win' : 'over');
  const p = $('panel');
  p.children[0].textContent = won ? 'The deep is bright again' : 'The lamp goes out';
  p.children[1].textContent = `${game.score.toLocaleString('en')} points${rec ? ', a new best' : `. Best: ${old.toLocaleString('en')}`}`;
  $('pMain').textContent = 'Play again';
  $('pMain').focus();
}

export function togglePause() {
  if (game.state === 'play') {
    setState('paused');
    $('panel').children[0].textContent = 'Paused';
    $('panel').children[1].textContent = 'Wick is catching a breath.';
    $('pMain').textContent = 'Keep digging';
    $('pMain').focus();
  } else if (game.state === 'paused') {
    setState('play');
    document.activeElement?.blur();
  }
}

/** Level 1 behind the title, with Wick in the open tunnel so that his drill is in view. */
export function loadTitleScene() {
  loadLevel(0);
  Object.assign(hero, { c: 9, r: 4, nc: 9, nr: 4, x: 9, y: 4 });
}

export function toTitle() {
  fadeTo(() => {
    game.easy = false;
    loadTitleScene();
    setState('title');
    unbanner();
    offerContinue();
  });
}

export function offerContinue() {
  const r = store.get('run', null),
    b = $('cont');
  b.hidden = !(r && r.level > 0 && r.level < LEVELS.length);
  if (!b.hidden) {
    b.textContent = `Continue level ${r.level + 1}${r.easy ? ', easy' : ''}`;
    b.onclick = () => newRun(r.easy, r);
  }
}
