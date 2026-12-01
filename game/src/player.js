// The survivor: movement, gathering, eating and building.
// Gathering is a timed channel: hold E (or hold the mouse) near a node
// and each completed channel yields resources until the node is spent.
import { PLAYER, COSTS, BUILD, FOOD, YIELD } from './config.js';
import { collides, canPlace, addBuilding, nearestNode } from './world.js';

export class Player {
  constructor(world) {
    this.reset(world);
  }
  reset(world) {
    this.x = world.spawn.x;
    this.y = world.spawn.y;
    this.dirX = 0;
    this.dirY = 1;
    this.hp = PLAYER.maxHp;
    this.hunger = PLAYER.maxHunger;
    this.inv = { wood: 0, stone: 0, berry: 0, meat: 0 };
    this.gatherTarget = null; // {node, kind}
    this.gatherProgress = 0;
    this.attackCooldown = 0;
    this.swing = 0; // axe swing animation timer
    this.hurtFlash = 0;
    this.moving = false;
    this.buildMode = null; // 'campfire' | 'wall' | 'spike' | null
  }
  get alive() { return this.hp > 0; }

  update(dt, input, world, game) {
    if (!this.alive) return;
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.swing = Math.max(0, this.swing - dt);
    this.hurtFlash = Math.max(0, this.hurtFlash - dt);

    // --- movement (WASD / arrows), axis-separated so walls slide ---
    let mx = (input.down('KeyD', 'ArrowRight') ? 1 : 0) - (input.down('KeyA', 'ArrowLeft') ? 1 : 0);
    let my = (input.down('KeyS', 'ArrowDown') ? 1 : 0) - (input.down('KeyW', 'ArrowUp') ? 1 : 0);
    const len = Math.hypot(mx, my);
    this.moving = len > 0;
    if (len > 0) {
      mx /= len; my /= len;
      this.dirX = mx; this.dirY = my;
      const step = PLAYER.speed * dt;
      if (!collides(world, this.x + mx * step, this.y, PLAYER.radius)) this.x += mx * step;
      if (!collides(world, this.x, this.y + my * step, PLAYER.radius)) this.y += my * step;
      this.gatherTarget = null;
      this.gatherProgress = 0;
    }

    // --- build-mode selection (1/2/3) and placement (click / Enter) ---
    if (input.pressed('Digit1')) this.buildMode = this.buildMode === 'campfire' ? null : 'campfire';
    if (input.pressed('Digit2')) this.buildMode = this.buildMode === 'wall' ? null : 'wall';
    if (input.pressed('Digit3')) this.buildMode = this.buildMode === 'spike' ? null : 'spike';
    if (input.pressed('Escape')) this.buildMode = null;
    if (this.buildMode && (input.consumeClick() || input.pressed('Enter'))) {
      this.tryBuild(world, game);
    }

    // --- gathering: hold E near a node, or hold mouse on the node ---
    const wantGather = input.down('KeyE') || input.mouse.down;
    if (wantGather && !this.buildMode) {
      const hit = nearestNode(world, this.x, this.y, PLAYER.gatherRange + 30);
      if (hit) {
        if (!this.gatherTarget || this.gatherTarget.node !== hit.node) {
          this.gatherTarget = hit;
          this.gatherProgress = 0;
        }
        this.gatherProgress += dt;
        this.swing = 0.25;
        if (this.gatherProgress >= PLAYER.gatherTime) {
          this.gatherProgress = 0;
          this.harvest(hit, game);
        }
      } else {
        this.gatherTarget = null;
        this.gatherProgress = 0;
      }
    } else if (!wantGather) {
      this.gatherTarget = null;
      this.gatherProgress = 0;
    }

    // --- attack: Space swings the axe at the nearest wolf ---
    if (input.pressed('Space')) this.tryAttack(game);
    // --- eating: Q berries, F cooked wolf meat ---
    if (input.pressed('KeyQ')) this.eat('berry', game);
    if (input.pressed('KeyF')) this.eat('meat', game);
  }

  harvest(hit, game) {
    const { node, kind } = hit;
    node.hp -= 1;
    const gain = YIELD[kind];
    for (const k of Object.keys(gain)) this.inv[k] += gain[k];
    if (kind === 'berry') node.berries = Math.max(0, node.berries - 1);
    game.audio.chop();
    game.floaters.push({ x: node.x, y: node.y - 20, text: `+${gain.wood || gain.stone || gain.berry || 0} ${kind === 'tree' ? 'wood' : kind === 'rock' ? 'stone' : 'berries'}`, t: 0, life: 1 });
    if (node.hp <= 0) {
      game.floaters.push({ x: node.x, y: node.y - 40, text: kind === 'tree' ? 'Tree felled' : kind === 'rock' ? 'Rock mined' : 'Bush picked clean', t: 0, life: 1.2 });
      this.gatherTarget = null;
    }
  }

  tryAttack(game) {
    if (this.attackCooldown > 0) return;
    this.attackCooldown = PLAYER.attackCooldown;
    this.swing = 0.3;
    const wolf = game.nearestWolf(this.x, this.y, PLAYER.attackRange + 20);
    if (wolf) {
      wolf.hp -= PLAYER.attackDamage;
      game.audio.chop();
      game.floaters.push({ x: wolf.x, y: wolf.y - 22, text: `-${PLAYER.attackDamage}`, t: 0, life: 0.8 });
      if (wolf.hp <= 0) game.killWolf(wolf);
    }
  }

  eat(kind, game) {
    if (this.inv[kind] <= 0) { game.audio.error(); return; }
    this.inv[kind] -= 1;
    const f = FOOD[kind];
    this.hunger = Math.min(PLAYER.maxHunger, this.hunger + f.hunger);
    this.hp = Math.min(PLAYER.maxHp, this.hp + f.hp);
    game.audio.eat();
    game.floaters.push({ x: this.x, y: this.y - 28, text: kind === 'berry' ? '+berry' : '+meat', t: 0, life: 0.9 });
  }

  canAfford(kind) {
    const c = COSTS[kind];
    return this.inv.wood >= c.wood && this.inv.stone >= c.stone;
  }

  tryBuild(world, game) {
    const kind = this.buildMode;
    if (!kind) return;
    if (!this.canAfford(kind)) {
      game.audio.error();
      game.toast = `Need ${COSTS[kind].wood} wood, ${COSTS[kind].stone} stone for ${BUILD[kind].name}`;
      game.toastT = 2;
      return;
    }
    // Place ahead of the player, in the direction they face.
    const px = this.x + this.dirX * 52;
    const py = this.y + this.dirY * 52;
    if (!canPlace(world, kind, px, py)) {
      game.audio.error();
      game.toast = 'No room here — move to open ground';
      game.toastT = 2;
      return;
    }
    this.inv.wood -= COSTS[kind].wood;
    this.inv.stone -= COSTS[kind].stone;
    addBuilding(world, kind, px, py, BUILD[kind].hp);
    game.builds += 1;
    game.audio.build();
    this.gatherTarget = null;
    this.gatherProgress = 0;
    game.floaters.push({ x: px, y: py - 26, text: `${BUILD[kind].name} built`, t: 0, life: 1.1 });
    this.buildMode = null;
  }

  hurt(amount, game) {
    if (!this.alive) return;
    this.hp -= amount;
    this.hurtFlash = 0.35;
    game.audio.hurt();
    if (this.hp <= 0) {
      this.hp = 0;
      game.onDeath();
    }
  }
}
