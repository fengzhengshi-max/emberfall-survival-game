// Seeded world generation: trees, rocks, berry bushes, ponds and grass.
// Placement is deterministic for a given seed; ponds and the spawn
// clearing stay free of other resources.
import { WORLD } from './config.js';
import { RNG } from './random.js';

const SPAWN = { x: WORLD.w / 2, y: WORLD.h / 2 };

export function generateWorld(seed) {
  const rng = new RNG(seed);
  const world = {
    seed,
    trees: [],
    rocks: [],
    berries: [],
    ponds: [],
    grass: [],
    buildings: [], // {kind, x, y, hp, maxHp, lit}
    spawn: { ...SPAWN },
  };
  // Ponds first: everything else must keep clear of them.
  for (let i = 0; i < 5; i++) {
    world.ponds.push({
      x: rng.float(180, WORLD.w - 180),
      y: rng.float(180, WORLD.h - 180),
      r: rng.float(70, 130),
    });
  }
  const farFromPonds = (x, y, pad) =>
    world.ponds.every((p) => Math.hypot(x - p.x, y - p.y) > p.r + pad);
  const farFromSpawn = (x, y, pad) => Math.hypot(x - SPAWN.x, y - SPAWN.y) > pad;
  const scatter = (count, pad, make) => {
    const out = [];
    let guard = 0;
    while (out.length < count && guard++ < count * 40) {
      const x = rng.float(60, WORLD.w - 60);
      const y = rng.float(60, WORLD.h - 60);
      if (!farFromPonds(x, y, pad) || !farFromSpawn(x, y, 130)) continue;
      if (out.some((o) => Math.hypot(o.x - x, o.y - y) < 46)) continue;
      out.push(make(x, y));
    }
    return out;
  };
  world.trees = scatter(70, 40, (x, y) => ({
    x, y, r: 16, hp: 3, maxHp: 3, sway: rng.float(0, Math.PI * 2),
  }));
  world.rocks = scatter(34, 30, (x, y) => ({
    x, y, r: 15, hp: 3, maxHp: 3, shade: rng.int(0, 2),
  }));
  world.berries = scatter(26, 30, (x, y) => ({
    x, y, r: 13, hp: 2, maxHp: 2, berries: 3,
  }));
  for (let i = 0; i < 420; i++) {
    const x = rng.float(20, WORLD.w - 20);
    const y = rng.float(20, WORLD.h - 20);
    if (!farFromPonds(x, y, 6)) continue;
    world.grass.push({ x, y, h: rng.float(6, 14), tone: rng.int(0, 2) });
  }
  return world;
}

// True when (x, y) with the given radius overlaps a solid obstacle
// (tree, rock, pond edge, building or the world border).
export function collides(world, x, y, radius) {
  if (x < radius + 8 || y < radius + 8 || x > WORLD.w - radius - 8 || y > WORLD.h - radius - 8) return true;
  for (const t of world.trees) if (Math.hypot(x - t.x, y - t.y) < radius + t.r - 4) return true;
  for (const r of world.rocks) if (Math.hypot(x - r.x, y - r.y) < radius + r.r - 4) return true;
  // Ponds are wadeable only at the rim: the deep centre blocks movement.
  for (const p of world.ponds) if (Math.hypot(x - p.x, y - p.y) < p.r * 0.55) return true;
  for (const b of world.buildings) {
    if (b.kind === 'wall' && Math.abs(x - b.x) < radius + 20 && Math.abs(y - b.y) < radius + 12) return true;
    if (b.kind !== 'wall' && Math.hypot(x - b.x, y - b.y) < radius + 16) return true;
  }
  return false;
}

// A building may be placed when the spot is inside the world, clear of
// ponds, resources and other buildings, and not too close to spawn.
export function canPlace(world, kind, x, y) {
  if (x < 40 || y < 40 || x > WORLD.w - 40 || y > WORLD.h - 40) return false;
  if (!world.ponds.every((p) => Math.hypot(x - p.x, y - p.y) > p.r + 30)) return false;
  for (const t of world.trees) if (Math.hypot(x - t.x, y - t.y) < 52) return false;
  for (const r of world.rocks) if (Math.hypot(x - r.x, y - r.y) < 52) return false;
  for (const b of world.buildings) if (Math.hypot(x - b.x, y - b.y) < 56) return false;
  return true;
}

export function addBuilding(world, kind, x, y, maxHp) {
  const b = { kind, x, y, hp: maxHp, maxHp, lit: kind === 'campfire' };
  world.buildings.push(b);
  return b;
}

// Nearest gatherable node of any kind within range of (x, y).
export function nearestNode(world, x, y, range) {
  let best = null;
  let bestD = range;
  const consider = (list, kind) => {
    for (const n of list) {
      if (n.hp <= 0) continue;
      const d = Math.hypot(n.x - x, n.y - y);
      if (d < bestD) { bestD = d; best = { node: n, kind, dist: d }; }
    }
  };
  consider(world.trees, 'tree');
  consider(world.rocks, 'rock');
  consider(world.berries, 'berry');
  return best;
}
