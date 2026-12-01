// Game state machine: title -> playing -> game over, day/night clock,
// hunger, night wolf waves, scoring and the camera. The game object is
// the single shared state that player, wolves and the renderer read.
import { DAY_LENGTH, NIGHT_LENGTH, PLAYER, WOLF, SCORE, WORLD, MEAT_LIFETIME } from './config.js';
import { generateWorld } from './world.js';
import { Player } from './player.js';
import { spawnWolves, updateWolf } from './wolves.js';
import { AudioSys } from './audio.js';
import { draw } from './render.js';

export class Game {
  constructor(canvas, seed = 7) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.seed = seed;
    this.audio = new AudioSys();
    this.state = 'title'; // 'title' | 'playing' | 'over'
    this.floaters = [];
    this.toast = '';
    this.toastT = 0;
    this.time = 0; // seconds in the current day/night cycle
    this.day = 1;
    this.isNight = false;
    this.wolves = [];
    this.wolvesSpawnedTonight = false;
    this.kills = 0;
    this.builds = 0;
    this.meat = [];
    this.camera = { x: 0, y: 0 };
    this.weather = { rain: 0, t: 0 }; // light drizzle that comes and goes
    this.reset(seed);
    // reset() leaves the game in 'playing' for restarts; a fresh load
    // must sit on the title screen until the player starts.
    this.state = 'title';
  }

  reset(seed = this.seed) {
    this.seed = seed;
    this.world = generateWorld(seed);
    this.player = new Player(this.world);
    this.wolves = [];
    this.meat = [];
    this.floaters = [];
    this.time = 0;
    this.day = 1;
    this.isNight = false;
    this.wolvesSpawnedTonight = false;
    this.kills = 0;
    this.builds = 0;
    this.toast = '';
    this.toastT = 0;
    this.state = 'playing';
  }

  get score() {
    return (this.day - 1) * SCORE.perDay + this.kills * SCORE.perWolf + this.builds * SCORE.perBuild;
  }

  get cycleLength() {
    return this.isNight ? NIGHT_LENGTH : DAY_LENGTH;
  }

  // Fraction of the current phase elapsed, 0..1 — used for sky colour.
  get phaseT() {
    return Math.min(1, this.time / this.cycleLength);
  }

  start() {
    this.state = 'playing';
    this.audio.ensure();
  }

  onDeath() {
    this.state = 'over';
    this.audio.gameOver();
  }

  nearestWolf(x, y, range) {
    let best = null;
    let bestD = range;
    for (const w of this.wolves) {
      const d = Math.hypot(w.x - x, w.y - y);
      if (d < bestD) { bestD = d; best = w; }
    }
    return best;
  }

  killWolf(wolf) {
    const i = this.wolves.indexOf(wolf);
    if (i >= 0) this.wolves.splice(i, 1);
    this.kills += 1;
    this.audio.wolfDie();
    this.meat.push({ x: wolf.x, y: wolf.y, n: WOLF.meatDrop, t: 0 });
    this.floaters.push({ x: wolf.x, y: wolf.y - 24, text: `Wolf slain! +${WOLF.meatDrop} meat`, t: 0, life: 1.4 });
  }

  update(dt, input) {
    if (this.state === 'title') {
      if (input.pressed('Enter') || input.pressed('Space') || input.consumeClick()) this.start();
      return;
    }
    if (this.state === 'over') {
      if (input.pressed('KeyR') || input.pressed('Enter') || input.consumeClick()) this.reset();
      return;
    }

    // --- clock: day rolls into night, night into a new day ---
    this.time += dt;
    if (this.time >= this.cycleLength) {
      this.time = 0;
      if (!this.isNight) {
        this.isNight = true;
        this.wolvesSpawnedTonight = false;
        this.toast = `Night ${this.day} — wolves are coming!`;
        this.toastT = 3;
        this.audio.wolfHowl();
      } else {
        this.isNight = false;
        this.day += 1;
        this.wolves = [];
        this.toast = `Day ${this.day} — you survived the night!`;
        this.toastT = 3;
        this.audio.day();
      }
    }

    // --- spawn the night's wolves once, shortly after dark ---
    if (this.isNight && !this.wolvesSpawnedTonight && this.time > 2) {
      this.wolvesSpawnedTonight = true;
      const pack = spawnWolves(this.world, this.player, this.day, WOLF.nightCount(this.day));
      this.wolves.push(...pack);
    }

    // --- hunger drains; an empty belly eats health ---
    const p = this.player;
    p.hunger = Math.max(0, p.hunger - PLAYER.hungerDrain * dt);
    if (p.hunger <= 0) {
      p.hp -= PLAYER.starveDps * dt;
      if (p.hp <= 0) { p.hp = 0; this.onDeath(); }
    }

    // --- weather: occasional light rain that slightly slows gathering ---
    this.weather.t += dt;
    if (this.weather.t > 20) {
      this.weather.t = 0;
      this.weather.rain = this.weather.rain > 0 ? 0 : 0.5;
    }

    this.player.update(dt, input, this.world, this);

    // --- wolves hunt; meat pickups ---
    for (const w of [...this.wolves]) updateWolf(w, dt, this.world, this.player, this);
    for (const m of [...this.meat]) {
      m.t += dt;
      if (Math.hypot(p.x - m.x, p.y - m.y) < 34) {
        p.inv.meat += m.n;
        this.meat.splice(this.meat.indexOf(m), 1);
        this.audio.pickup();
        this.floaters.push({ x: m.x, y: m.y - 18, text: `+${m.n} wolf meat`, t: 0, life: 1 });
      } else if (m.t > MEAT_LIFETIME) {
        this.meat.splice(this.meat.indexOf(m), 1);
      }
    }

    // --- floaters and toast age out ---
    for (const f of [...this.floaters]) {
      f.t += dt;
      if (f.t > f.life) this.floaters.splice(this.floaters.indexOf(f), 1);
    }
    this.toastT = Math.max(0, this.toastT - dt);

    // --- camera follows the player, clamped to the world ---
    const vw = this.canvas.width;
    const vh = this.canvas.height;
    this.camera.x = Math.max(0, Math.min(WORLD.w - vw, p.x - vw / 2));
    this.camera.y = Math.max(0, Math.min(WORLD.h - vh, p.y - vh / 2));
  }

  render() {
    draw(this.ctx, this);
  }
}
