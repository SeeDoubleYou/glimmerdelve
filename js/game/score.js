import { audio } from '../audio.js';
import { game, hero } from './state.js';
import { toast } from '../ui.js';
import { worldX, worldY } from '../utils.js';

export function gain(n, x, y, col, text) {
  const step = game.easy ? 8000 : 15000,
    before = (game.score / step) | 0;
  game.score += Math.round(n);
  if (x !== undefined) toast(text || '+' + Math.round(n), x, y, col);
  if (((game.score / step) | 0) > before && game.lives < 7) {
    game.lives++;
    audio.play('life');
    toast('Extra life', worldX(hero.x), worldY(hero.y) + 0.7, '#ffb454');
  }
}
