// Boot + main loop. URL parameters: ?seed=N (world seed, default 7)
// and ?shot=cover|night|gather|dawn (screenshot presets). The loop is
// fixed-stepped at 60 Hz with a frame cap so tab lag cannot fast-forward.
import { Game } from './game.js';
import { Input } from './input.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const params = new URLSearchParams(location.search);
const seed = Number.parseInt(params.get('seed') || '7', 10) || 7;

const game = new Game(canvas, seed);
const input = new Input(canvas);

// Screenshot presets skip the title screen into a live game state.
const shot = params.get('shot');
if (shot) {
  game.state = 'playing';
  applyShot(game, shot);
}

// Expose the live game for automated testing (Playwright drives it).
window.__game = game;
window.__input = input;
// Record the first page error so tests can fail on it explicitly.
window.__error = null;
window.addEventListener('error', (e) => { if (!window.__error) window.__error = String(e.message || e.error); });

let last = performance.now();
let acc = 0;
const STEP = 1 / 60;

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  acc += dt;
  let steps = 0;
  while (acc >= STEP && steps < 5) {
    game.update(STEP, input);
    acc -= STEP;
    steps++;
  }
  if (steps === 5) acc = 0; // drop backlog after a long stall
  game.render();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
