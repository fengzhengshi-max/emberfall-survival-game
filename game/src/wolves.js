// Night wolves: spawn at the world edge, hunt the player, fear lit
// campfires, chew through walls and spikes, and drop wolf meat when slain.
import { WOLF, WORLD, BUILD } from './config.js';
import { mulberry32 } from './random.js';

export class Wolf {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.hp = WOLF.hp;
    this.maxHp = WOLF.hp;
    this.attackCooldown = 0;
    this.targetBuilding = null;
    // Visual bob phase, derived from position so it stays deterministic.
    this.phase = ((x * 0.37 + y * 0.73) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
  }
}

export function spawnWolves(world, player, day, count) {
  const rand = mulberry32((world.seed ^ (day * 2654435761)) >>> 0);
  const wolves = [];
  for (let i = 0; i < count; i++) {
    // Pick a random edge point, away from the player.
    const edge = Math.floor(rand() * 4);
    let x; let y;
    if (edge === 0) { x = rand() * WORLD.w; y = 60; }
    else if (edge === 1) { x = rand() * WORLD.w; y = WORLD.h - 60; }
    else if (edge === 2) { x = 60; y = rand() * WORLD.h; }
    else { x = WORLD.w - 60; y = rand() * WORLD.h; }
    if (Math.hypot(x - player.x, y - player.y) < 500) {
      x = WORLD.w - x; y = WORLD.h - y;
    }
    wolves.push(new Wolf(x, y));
  }
  return wolves;
}

// One wolf step: steer toward the player, but stop at a lit campfire's
// fear radius, and attack a wall/spike blocking the way instead.
export function updateWolf(wolf, dt, world, player, game) {
  wolf.attackCooldown = Math.max(0, wolf.attackCooldown - dt);
  const dx = player.x - wolf.x;
  const dy = player.y - wolf.y;
  const dist = Math.hypot(dx, dy) || 1;
  const nx = dx / dist;
  const ny = dy / dist;

  // A lit campfire holds wolves off: they circle at the fear radius.
  const fire = world.buildings.find(
    (b) => b.kind === 'campfire' && b.lit && Math.hypot(player.x - b.x, player.y - b.y) < WOLF.fireFear + 60
      && Math.hypot(wolf.x - b.x, wolf.y - b.y) < WOLF.fireFear,
  );
  let tx = nx;
  let ty = ny;
  if (fire) {
    // Strafe around the fire instead of charging through it.
    const fx = wolf.x - fire.x;
    const fy = wolf.y - fire.y;
    const fl = Math.hypot(fx, fy) || 1;
    tx = -fy / fl;
    ty = fx / fl;
  }

  // A building in the way gets chewed on instead of walked through.
  const blocker = world.buildings.find((b) => {
    if (b.kind === 'campfire') return false;
    const d = Math.hypot(wolf.x + tx * 20 - b.x, wolf.y + ty * 20 - b.y);
    return d < 34;
  });
  if (blocker) {
    wolf.targetBuilding = blocker;
    if (wolf.attackCooldown <= 0) {
      wolf.attackCooldown = WOLF.attackCooldown;
      blocker.hp -= WOLF.damage;
      if (blocker.kind === 'spike') {
        wolf.hp -= 12; // spikes bite back
        if (wolf.hp <= 0) { game.killWolf(wolf); return; }
      }
      if (blocker.hp <= 0) {
        world.buildings.splice(world.buildings.indexOf(blocker), 1);
        game.floaters.push({ x: blocker.x, y: blocker.y - 20, text: `${BUILD[blocker.kind].name} destroyed`, t: 0, life: 1.2 });
      }
    }
    return;
  }
  wolf.targetBuilding = null;

  const speed = fire ? WOLF.speed * 0.75 : WOLF.speed;
  wolf.x += tx * speed * dt;
  wolf.y += ty * speed * dt;
  wolf.x = Math.max(20, Math.min(WORLD.w - 20, wolf.x));
  wolf.y = Math.max(20, Math.min(WORLD.h - 20, wolf.y));

  // Close enough to bite the player.
  if (dist < WOLF.radius + 18 && wolf.attackCooldown <= 0) {
    wolf.attackCooldown = WOLF.attackCooldown;
    player.hurt(WOLF.damage, game);
  }
}
