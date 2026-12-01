// Screenshot presets: ?shot=cover|night|gather|dawn fast-forwards the
// game into a real, representative state (no staged fake scenes —
// the world, the player and the wolves are the live game objects).
import { WORLD } from './config.js';
import { nearestNode } from './world.js';

// Put the player next to the nearest tree so the frame shows gathering.
function parkByTree(game) {
  const hit = nearestNode(game.world, game.world.spawn.x, game.world.spawn.y, 900);
  if (!hit) return;
  game.player.x = hit.node.x + 44;
  game.player.y = hit.node.y + 20;
  game.player.dirX = -1;
  game.player.dirY = 0;
  game.player.gatherTarget = hit;
  game.player.gatherProgress = 0.3;
}

export function applyShot(game, shot) {
  const p = game.player;
  // Screenshots stay clean: no rain streaks over the preset frame.
  game.weather.rain = 0;
  game.weather.t = 0;
  if (shot === 'cover') {
    // Bright day one, survivor beside a tree with a campfire already lit.
    game.state = 'playing';
    game.isNight = false;
    game.day = 1;
    game.time = 12;
    p.inv = { wood: 12, stone: 8, berry: 5, meat: 2 };
    game.world.buildings.push({ kind: 'campfire', x: game.world.spawn.x + 90, y: game.world.spawn.y + 40, hp: 120, maxHp: 120, lit: true });
    game.world.buildings.push({ kind: 'wall', x: game.world.spawn.x + 40, y: game.world.spawn.y + 90, hp: 150, maxHp: 150, lit: false });
    game.builds = 2;
    parkByTree(game);
  } else if (shot === 'night') {
    // Deep night: a wolf pack closing on a fire-lit camp.
    game.state = 'playing';
    game.isNight = true;
    game.day = 2;
    game.time = 14;
    p.inv = { wood: 9, stone: 6, berry: 3, meat: 4 };
    p.x = game.world.spawn.x;
    p.y = game.world.spawn.y;
    const fx = p.x + 70;
    const fy = p.y + 30;
    game.world.buildings.push({ kind: 'campfire', x: fx, y: fy, hp: 120, maxHp: 120, lit: true });
    game.world.buildings.push({ kind: 'wall', x: p.x - 80, y: p.y + 60, hp: 150, maxHp: 150, lit: false });
    game.world.buildings.push({ kind: 'spike', x: p.x + 130, y: p.y - 40, hp: 80, maxHp: 80, lit: false });
    game.builds = 3;
    game.wolves = [
      { x: fx + 210, y: fy - 60, hp: 60, maxHp: 60, attackCooldown: 0, targetBuilding: null, phase: 0 },
      { x: fx + 240, y: fy + 70, hp: 60, maxHp: 60, attackCooldown: 0, targetBuilding: null, phase: 1.2 },
      { x: fx + 180, y: fy + 140, hp: 42, maxHp: 60, attackCooldown: 0, targetBuilding: null, phase: 2.1 },
      { x: fx - 190, y: fy - 90, hp: 60, maxHp: 60, attackCooldown: 0, targetBuilding: null, phase: 3.0 },
    ];
    game.kills = 1;
    game.toast = 'Night 2 — wolves are coming!';
    game.toastT = 3;
  } else if (shot === 'gather') {
    // Mid-morning gathering: axe mid-swing on a tree, HUD full.
    game.state = 'playing';
    game.isNight = false;
    game.day = 1;
    game.time = 30;
    p.inv = { wood: 6, stone: 4, berry: 2, meat: 0 };
    parkByTree(game);
    p.swing = 0.2;
    game.floaters.push({ x: p.x + 40, y: p.y - 40, text: '+3 wood', t: 0, life: 1 });
  } else if (shot === 'dawn') {
    // First light after surviving night one: dawn sky, one wolf fleeing.
    game.state = 'playing';
    game.isNight = false;
    game.day = 2;
    game.time = 0.5;
    p.inv = { wood: 4, stone: 2, berry: 1, meat: 2 };
    p.x = game.world.spawn.x;
    p.y = game.world.spawn.y;
    game.world.buildings.push({ kind: 'campfire', x: p.x + 80, y: p.y + 30, hp: 90, maxHp: 120, lit: true });
    game.kills = 2;
    game.builds = 1;
    game.wolves = [
      { x: p.x + 320, y: p.y - 120, hp: 26, maxHp: 60, attackCooldown: 0, targetBuilding: null, phase: 0.5 },
    ];
    game.meat.push({ x: p.x + 120, y: p.y + 90, n: 2, t: 0 });
    game.toast = 'Day 2 — you survived the night!';
    game.toastT = 3;
  }
  // Centre the camera on the player for the shot.
  game.camera.x = Math.max(0, Math.min(WORLD.w - 1280, p.x - 640));
  game.camera.y = Math.max(0, Math.min(WORLD.h - 720, p.y - 360));
}
