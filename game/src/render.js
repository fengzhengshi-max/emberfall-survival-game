// All drawing: the world, its creatures, night lighting, weather and
// the HUD (health, hunger, inventory, build menu, title, game over).
// The renderer only reads game state — it never mutates it.
import { WORLD, VIEW, COSTS, BUILD, DAY_LENGTH, NIGHT_LENGTH, PLAYER } from './config.js';

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

function bar(ctx, x, y, w, h, frac, fill, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#222';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w * clamp(frac, 0, 1), h);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 6, y + h / 2 + 0.5);
}

export function draw(ctx, game) {
  const { canvas } = ctx;
  const W = canvas.width;
  const H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  if (game.state === 'title') { drawTitle(ctx, game); return; }

  const cam = game.camera;
  const p = game.player;
  const world = game.world;

  // --- ground: a green field that warms at dusk and cools at night ---
  const sky = skyColor(game);
  ctx.fillStyle = sky.ground;
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.translate(-cam.x, -cam.y);

  // Ponds.
  for (const pond of world.ponds) {
    ctx.fillStyle = sky.water;
    ctx.beginPath();
    ctx.ellipse(pond.x, pond.y, pond.r, pond.r * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(pond.x, pond.y - pond.r * 0.18, pond.r * 0.6, pond.r * 0.32, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
  }
  // Grass tufts.
  for (const g of world.grass) {
    if (g.x < cam.x - 20 || g.x > cam.x + W + 20 || g.y < cam.y - 20 || g.y > cam.y + H + 20) continue;
    ctx.strokeStyle = ['#4d8a3f', '#5d9c46', '#3f7a37'][g.tone];
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(g.x, g.y);
    ctx.lineTo(g.x - 3, g.y - g.h);
    ctx.moveTo(g.x + 2, g.y);
    ctx.lineTo(g.x + 4, g.y - g.h * 0.8);
    ctx.stroke();
  }
  // Berry bushes.
  for (const b of world.berries) {
    if (b.hp <= 0) continue;
    ctx.fillStyle = '#2f6b2a';
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3f8a35';
    ctx.beginPath(); ctx.arc(b.x - 4, b.y - 4, b.r, 0, Math.PI * 2); ctx.fill();
    if (b.berries > 0) {
      ctx.fillStyle = '#d63d5c';
      for (let i = 0; i < b.berries; i++) {
        const a = (i / 3) * Math.PI * 2;
        ctx.beginPath(); ctx.arc(b.x + Math.cos(a) * 8, b.y + Math.sin(a) * 7, 3, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  // Trees (sway gently; stumps when felled).
  for (const t of world.trees) {
    const sway = Math.sin(game.time * 1.2 + t.sway) * 2;
    ctx.fillStyle = '#6b4a2b';
    ctx.fillRect(t.x - 4, t.y - 6, 8, 18);
    if (t.hp > 0) {
      ctx.fillStyle = '#2e7d32';
      ctx.beginPath(); ctx.arc(t.x + sway, t.y - 22, 20, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#388e3c';
      ctx.beginPath(); ctx.arc(t.x + sway - 6, t.y - 30, 13, 0, Math.PI * 2); ctx.fill();
      if (t.hp < t.maxHp) {
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`${t.hp}/${t.maxHp}`, t.x, t.y - 46);
      }
    } else {
      ctx.fillStyle = '#8d6e4a';
      ctx.beginPath(); ctx.ellipse(t.x, t.y + 8, 10, 5, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Rocks.
  for (const r of world.rocks) {
    if (r.hp <= 0) continue;
    ctx.fillStyle = ['#8a8f96', '#7a7f87', '#9aa0a8'][r.shade];
    ctx.beginPath();
    ctx.moveTo(r.x - r.r, r.y + r.r * 0.6);
    ctx.lineTo(r.x - r.r * 0.5, r.y - r.r);
    ctx.lineTo(r.x + r.r * 0.6, r.y - r.r * 0.8);
    ctx.lineTo(r.x + r.r, r.y + r.r * 0.5);
    ctx.closePath(); ctx.fill();
    if (r.hp < r.maxHp) {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(`${r.hp}/${r.maxHp}`, r.x, r.y - r.r - 8);
    }
  }
  // Buildings.
  for (const b of world.buildings) drawBuilding(ctx, b, game);
  // Dropped wolf meat.
  for (const m of game.meat) {
    ctx.fillStyle = '#a33';
    ctx.beginPath(); ctx.arc(m.x, m.y, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d66';
    ctx.beginPath(); ctx.arc(m.x - 3, m.y - 3, 4, 0, Math.PI * 2); ctx.fill();
  }
  // Wolves.
  for (const w of game.wolves) drawWolf(ctx, w, game);
  // The player.
  drawPlayer(ctx, p, game);
  // Gather progress ring over the target node.
  if (p.gatherTarget) {
    const n = p.gatherTarget.node;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(n.x, n.y, 26, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (p.gatherProgress / PLAYER.gatherTime));
    ctx.stroke();
  }
  // Build ghost: where the selected building would land.
  if (p.buildMode && game.state === 'playing') {
    const gx = p.x + p.dirX * 52;
    const gy = p.y + p.dirY * 52;
    ctx.globalAlpha = 0.55;
    drawBuilding(ctx, { kind: p.buildMode, x: gx, y: gy, hp: 1, maxHp: 1, lit: false }, game);
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  // --- night darkness + campfire glow ---
  drawLighting(ctx, game);
  // --- rain streaks ---
  if (game.weather.rain > 0) {
    ctx.strokeStyle = 'rgba(180,200,255,0.35)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 40; i++) {
      const rx = ((i * 173 + game.time * 320) % (W + 40)) - 20;
      const ry = (i * 97 + game.time * 500) % H;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 6, ry + 16); ctx.stroke();
    }
  }
  // --- floaters ---
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  for (const f of game.floaters) {
    ctx.globalAlpha = 1 - f.t / f.life;
    ctx.fillStyle = '#fff';
    ctx.fillText(f.text, f.x - cam.x, f.y - cam.y - f.t * 22);
  }
  ctx.globalAlpha = 1;

  drawHUD(ctx, game);

  if (game.state === 'over') drawGameOver(ctx, game);
}

function skyColor(game) {
  // Day: bright green; dusk: amber; night: deep blue-green.
  if (!game.isNight) {
    const dusk = clamp((game.phaseT - 0.75) / 0.25, 0, 1);
    return {
      ground: dusk > 0 ? '#8a9a4b' : '#6da34f',
      water: dusk > 0 ? '#4a7a9a' : '#4d8fb5',
    };
  }
  const dawn = clamp(game.phaseT / 0.25, 0, 1);
  return {
    ground: dawn > 0 ? '#4a6a4a' : '#2e4a38',
    water: '#2a4a66',
  };
}

function drawBuilding(ctx, b, game) {
  if (b.kind === 'campfire') {
    ctx.fillStyle = '#7a7a7a';
    ctx.beginPath(); ctx.arc(b.x, b.y, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5d4037';
    ctx.fillRect(b.x - 12, b.y - 3, 24, 5);
    ctx.fillRect(b.x - 12, b.y - 3, 5, 24);
    if (b.lit) {
      const flick = 1 + Math.sin(game.time * 9 + b.x) * 0.15;
      ctx.fillStyle = '#ff9800';
      ctx.beginPath(); ctx.arc(b.x, b.y - 8, 10 * flick, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffeb3b';
      ctx.beginPath(); ctx.arc(b.x, b.y - 10, 5.5 * flick, 0, Math.PI * 2); ctx.fill();
    }
  } else if (b.kind === 'wall') {
    ctx.fillStyle = '#8d6e4a';
    ctx.fillRect(b.x - 20, b.y - 12, 40, 24);
    ctx.strokeStyle = '#6b4a2b';
    ctx.lineWidth = 2;
    ctx.strokeRect(b.x - 20, b.y - 12, 40, 24);
    ctx.beginPath(); ctx.moveTo(b.x, b.y - 12); ctx.lineTo(b.x, b.y + 12); ctx.stroke();
  } else if (b.kind === 'spike') {
    ctx.fillStyle = '#9c7a4a';
    ctx.beginPath(); ctx.ellipse(b.x, b.y, 16, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8e8e8';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(b.x + i * 9 - 4, b.y + 4);
      ctx.lineTo(b.x + i * 9, b.y - 12);
      ctx.lineTo(b.x + i * 9 + 4, b.y + 4);
      ctx.closePath(); ctx.fill();
    }
  }
  // Damage bar for hurt buildings.
  if (b.hp < b.maxHp) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(b.x - 18, b.y - 30, 36, 5);
    ctx.fillStyle = '#f44336';
    ctx.fillRect(b.x - 18, b.y - 30, 36 * (b.hp / b.maxHp), 5);
  }
}

function drawWolf(ctx, w, game) {
  const bob = Math.sin(game.time * 8 + w.phase) * 2;
  ctx.fillStyle = '#5d5d6e';
  ctx.beginPath(); ctx.ellipse(w.x, w.y + bob, 18, 11, 0, 0, Math.PI * 2); ctx.fill();
  const facing = game.player.x >= w.x ? 1 : -1;
  ctx.beginPath(); ctx.arc(w.x + facing * 14, w.y - 6 + bob, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5d5d6e';
  ctx.beginPath();
  ctx.moveTo(w.x + facing * 10, w.y - 12 + bob);
  ctx.lineTo(w.x + facing * 8, w.y - 20 + bob);
  ctx.lineTo(w.x + facing * 15, w.y - 12 + bob);
  ctx.closePath(); ctx.fill();
  // Glowing eyes — the threat you can spot in the dark.
  ctx.fillStyle = '#ff5252';
  ctx.beginPath(); ctx.arc(w.x + facing * 16, w.y - 8 + bob, 2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(w.x + facing * 11, w.y - 8 + bob, 2, 0, Math.PI * 2); ctx.fill();
  if (w.hp < w.maxHp) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(w.x - 16, w.y - 28, 32, 4);
    ctx.fillStyle = '#f44336';
    ctx.fillRect(w.x - 16, w.y - 28, 32 * (w.hp / w.maxHp), 4);
  }
}

function drawPlayer(ctx, p, game) {
  // Hurt flash ring.
  if (p.hurtFlash > 0) {
    ctx.strokeStyle = `rgba(255,60,60,${p.hurtFlash})`;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(p.x, p.y, 24, 0, Math.PI * 2); ctx.stroke();
  }
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 14, 14, 5, 0, 0, Math.PI * 2); ctx.fill();
  // Body: hooded survivor.
  const bob = p.moving ? Math.sin(game.time * 12) * 2 : 0;
  ctx.fillStyle = '#7a4a2b';
  ctx.beginPath(); ctx.arc(p.x, p.y + bob, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath(); ctx.arc(p.x, p.y - 4 + bob, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4a3220';
  ctx.beginPath(); ctx.arc(p.x, p.y - 6 + bob, 9, Math.PI, Math.PI * 2); ctx.fill();
  // Axe, swung when gathering or attacking.
  const swingA = p.swing > 0 ? Math.sin((p.swing / 0.3) * Math.PI) * 1.2 : 0.4;
  const ax = p.x + p.dirX * 18 + Math.cos(swingA) * 8;
  const ay = p.y + p.dirY * 14 + bob - 4;
  ctx.strokeStyle = '#6b4a2b';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(p.x, p.y + bob); ctx.lineTo(ax, ay); ctx.stroke();
  ctx.fillStyle = '#b0bec5';
  ctx.beginPath(); ctx.arc(ax, ay, 6, 0, Math.PI * 2); ctx.fill();
  // Name tag so screenshots read clearly.
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('YOU', p.x, p.y - 26 + bob);
}

function drawLighting(ctx, game) {
  if (!game.isNight) {
    // Dusk dimming in the last quarter of the day.
    const dusk = clamp((game.phaseT - 0.75) / 0.25, 0, 1);
    if (dusk > 0) {
      ctx.fillStyle = `rgba(20,16,60,${dusk * 0.25})`;
      ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    }
    return;
  }
  const dawn = clamp(game.phaseT / 0.25, 0, 1);
  const dark = 0.55 * (1 - dawn);
  ctx.fillStyle = `rgba(8,12,40,${dark})`;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  // Campfire light punches holes in the dark.
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  for (const b of game.world.buildings) {
    if (b.kind !== 'campfire' || !b.lit) continue;
    const sx = b.x - game.camera.x;
    const sy = b.y - game.camera.y;
    const r = 150 + Math.sin(game.time * 7) * 12;
    const g = ctx.createRadialGradient(sx, sy, 10, sx, sy, r);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
  }
  // A small halo around the player so you are never blind.
  const px = game.player.x - game.camera.x;
  const py = game.player.y - game.camera.y;
  const pg = ctx.createRadialGradient(px, py, 8, px, py, 90);
  pg.addColorStop(0, 'rgba(0,0,0,0.9)');
  pg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = pg;
  ctx.beginPath(); ctx.arc(px, py, 90, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawHUD(ctx, game) {
  const W = ctx.canvas.width;
  const p = game.player;
  // Top-left: health + hunger.
  bar(ctx, 16, 16, 220, 18, p.hp / 100, '#e53935', `HP ${Math.ceil(p.hp)}`);
  bar(ctx, 16, 42, 220, 18, p.hunger / 100, '#fb8c00', `FOOD ${Math.ceil(p.hunger)}`);
  // Top-center: day / phase clock.
  const total = game.isNight ? NIGHT_LENGTH : DAY_LENGTH;
  const phaseName = game.isNight ? 'NIGHT' : 'DAY';
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(W / 2 - 150, 14, 300, 46);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Day ${game.day} — ${phaseName}`, W / 2, 34);
  ctx.fillStyle = '#888';
  ctx.fillRect(W / 2 - 130, 44, 260, 6);
  ctx.fillStyle = game.isNight ? '#7e57c2' : '#ffca28';
  ctx.fillRect(W / 2 - 130, 44, 260 * (game.time / total), 6);
  // Top-right: score.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(W - 216, 14, 200, 46);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`Score ${game.score}`, W - 28, 32);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#ccc';
  ctx.fillText(`Wolves ${game.kills}  Built ${game.builds}`, W - 28, 50);
  // Night warning banner.
  if (game.isNight && game.wolves.length > 0) {
    ctx.fillStyle = '#ff5252';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`! ${game.wolves.length} WOLVES NEARBY !`, W / 2, 84);
  }
  // Toast under the clock.
  if (game.toastT > 0 && game.toast) {
    ctx.globalAlpha = Math.min(1, game.toastT);
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    const tw = ctx.measureText(game.toast).width + 28;
    ctx.fillRect(W / 2 - tw / 2, 92, tw, 30);
    ctx.fillStyle = '#ffe082';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(game.toast, W / 2, 112);
    ctx.globalAlpha = 1;
  }
  // Bottom: inventory bar + build menu.
  const items = [
    { key: 'wood', label: 'Wood', icon: '🪵', n: p.inv.wood },
    { key: 'stone', label: 'Stone', icon: '🪨', n: p.inv.stone },
    { key: 'berry', label: 'Berry', icon: '🫐', n: p.inv.berry },
    { key: 'meat', label: 'Meat', icon: '🍖', n: p.inv.meat },
  ];
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(16, ctx.canvas.height - 64, 300, 48);
  ctx.font = '15px sans-serif';
  ctx.textAlign = 'left';
  items.forEach((it, i) => {
    const x = 28 + i * 74;
    ctx.fillStyle = '#fff';
    ctx.fillText(`${it.icon} ${it.n}`, x, ctx.canvas.height - 38);
  });
  // Build menu (bottom-right).
  const builds = [
    { key: '1', kind: 'campfire', label: `${BUILD.campfire.name} 5W 3S` },
    { key: '2', kind: 'wall', label: `${BUILD.wall.name} 4W` },
    { key: '3', kind: 'spike', label: `${BUILD.spike.name} 3W 2S` },
  ];
  builds.forEach((b, i) => {
    const x = W - 330 + i * 108;
    const y = ctx.canvas.height - 64;
    const afford = p.canAfford(b.kind);
    const active = p.buildMode === b.kind;
    ctx.fillStyle = active ? 'rgba(255,202,40,0.85)' : afford ? 'rgba(0,0,0,0.55)' : 'rgba(0,0,0,0.35)';
    ctx.fillRect(x, y, 100, 48);
    ctx.fillStyle = active ? '#000' : afford ? '#fff' : '#999';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`[${b.key}] ${BUILD[b.kind].name}`, x + 50, y + 19);
    ctx.font = '11px sans-serif';
    ctx.fillText(b.label.split('  ')[1] || '', x + 50, y + 36);
  });
  // Controls hint.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('WASD move · E gather · Space attack · Q eat berry · F eat meat · 1/2/3 build · click to place', 16, ctx.canvas.height - 74);
}

function drawTitle(ctx, game) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1a2f4a');
  g.addColorStop(0.6, '#2e4a38');
  g.addColorStop(1, '#101a12');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Moon + fire glow decoration.
  ctx.fillStyle = '#f5f0c8';
  ctx.beginPath(); ctx.arc(W - 220, 120, 52, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ff9800';
  ctx.beginPath(); ctx.arc(W / 2, H - 150, 60, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffeb3b';
  ctx.beginPath(); ctx.arc(W / 2, H - 150, 30, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.font = 'bold 56px sans-serif';
  ctx.fillText('EMBERFALL', W / 2, 190);
  ctx.fillStyle = '#ffb74d';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('Last Light of the Hollow', W / 2, 232);
  ctx.fillStyle = '#ddd';
  ctx.font = '17px sans-serif';
  ctx.fillText('Chop wood and stone by day. Light a fire and raise walls by night.', W / 2, 300);
  ctx.fillText('Wolves hunt after dark — they fear fire, but they will chew through wood.', W / 2, 328);
  ctx.fillText('Eat berries and wolf meat to stay alive. How many dawns can you see?', W / 2, 356);
  ctx.fillStyle = '#ffca28';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('Press ENTER or click to begin', W / 2, 430);
  ctx.fillStyle = '#bbb';
  ctx.font = '14px sans-serif';
  ctx.fillText('WASD move · E gather · Space attack · Q/F eat · 1/2/3 build · R restart after death', W / 2, 480);
  ctx.fillText(`Seed ${game.seed} · a new world every run`, W / 2, 506);
}

function drawGameOver(ctx, game) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  ctx.fillStyle = 'rgba(10,8,8,0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.font = 'bold 48px sans-serif';
  ctx.fillText('THE HOLLOW CLAIMS YOU', W / 2, H / 2 - 90);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = '#ffb74d';
  ctx.fillText(`You survived ${game.day - 1} night${game.day - 1 === 1 ? '' : 's'} · slew ${game.kills} wolves · raised ${game.builds} buildings`, W / 2, H / 2 - 40);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(`Final score: ${game.score}`, W / 2, H / 2 + 10);
  ctx.font = '18px sans-serif';
  ctx.fillStyle = '#ccc';
  ctx.fillText('Press R or click to try again', W / 2, H / 2 + 60);
}
