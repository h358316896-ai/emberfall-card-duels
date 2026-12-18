// main.js — boots Emberfall Duels on the canvas, runs the frame loop and
// turns mouse and keyboard input into engine calls. Play a card by clicking
// it (or pressing its number key), end the turn with the button or E.

import { createGame, startRun, playCard, endTurn, update } from './state.js';
import { render, handLayout, UI } from './render.js';
import { stageShot } from './shots.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 20261218);

const game = createGame(seed);
if (params.get('shot')) stageShot(game, params.get('shot'));
window.__game = game; // a handle for the maker's own browser playtests

let last = performance.now();
function frame(now) {
  const dt = Math.min(50, now - last);
  last = now;
  update(game, dt);
  render(ctx, game);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

function canvasPoint(evt) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((evt.clientX - rect.left) / rect.width) * canvas.width,
    y: ((evt.clientY - rect.top) / rect.height) * canvas.height,
  };
}

function inRect(p, r) {
  return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}

canvas.addEventListener('pointermove', (evt) => {
  const p = canvasPoint(evt);
  game.hoverUid = null;
  if (game.screen !== 'battle') return;
  const layout = handLayout(game.hand.length);
  for (let i = game.hand.length - 1; i >= 0; i--) {
    if (inRect(p, layout[i])) { game.hoverUid = game.hand[i].uid; break; }
  }
});

canvas.addEventListener('pointerdown', (evt) => {
  sfx.unlock();
  const p = canvasPoint(evt);
  if (game.screen === 'title') {
    if (inRect(p, UI.startButton)) { sfx.click(); startRun(game); }
    return;
  }
  if (game.screen === 'victory' || game.screen === 'defeat') {
    if (inRect(p, UI.againButton)) { sfx.click(); startRun(game); }
    return;
  }
  if (inRect(p, UI.endTurnButton)) { sfx.click(); endTurn(game); return; }
  const layout = handLayout(game.hand.length);
  for (let i = game.hand.length - 1; i >= 0; i--) {
    if (inRect(p, layout[i])) { playCard(game, game.hand[i].uid); break; }
  }
});

window.addEventListener('keydown', (evt) => {
  if (game.screen === 'title') {
    if (evt.key === 'Enter' || evt.key === ' ') { sfx.unlock(); startRun(game); }
    return;
  }
  if (game.screen === 'victory' || game.screen === 'defeat') {
    if (evt.key === 'Enter') startRun(game);
    return;
  }
  if (evt.key === 'e' || evt.key === 'E' || evt.key === 'Enter') { endTurn(game); return; }
  const n = Number(evt.key);
  if (n >= 1 && n <= game.hand.length) playCard(game, game.hand[n - 1].uid);
});
