// Gobble Dash — one job: everything the turkey must dodge or collect:
// glowing ovens, falling carving knives (telegraphed first), corn and feathers.

import {
  GROUND_Y, OVEN_W, OVEN_H, KNIFE_FALL_SPEED, KNIFE_TELEGRAPH, PALETTE,
} from './config.js';
import { range } from './rng.js';

export function createObstacles() {
  return {
    ovens: [],       // { x, w, h, phase }
    knives: [],      // { x, y, state: 'warn' | 'fall' | 'stuck', timer }
    corns: [],       // { x, y, taken }
    feathers: [],    // { x, y, taken, phase }
    nextOvenAt: 900,
    nextKnifeAt: 1400,
    nextCornAt: 700,
    nextFeatherAt: 1600,
  };
}

function spawnOven(obs, x, rng) {
  obs.ovens.push({ x, w: OVEN_W, h: OVEN_H, phase: rng() * Math.PI * 2 });
}

function spawnKnife(obs, x) {
  obs.knives.push({ x, y: -60, state: 'warn', timer: KNIFE_TELEGRAPH });
}

function spawnCorn(obs, x, rng) {
  const high = rng() < 0.45;
  obs.corns.push({ x, y: high ? GROUND_Y - 118 : GROUND_Y - 20, taken: false });
}

function spawnFeather(obs, x, rng) {
  obs.feathers.push({ x, y: GROUND_Y - 130, taken: false, phase: rng() * Math.PI * 2 });
}

export function updateObstacles(obs, dt, turkeyX, meters, stage, rng) {
  const ahead = turkeyX + 1500;

  // Ovens: one every stage.ovenEvery metres of world, never two on top of each other.
  while (obs.nextOvenAt < ahead) {
    spawnOven(obs, obs.nextOvenAt, rng);
    obs.nextOvenAt += stage.ovenEvery * range(rng, 0.85, 1.25);
  }
  // Knives: a falling blade every stage.knifeEvery seconds of travel.
  while (obs.nextKnifeAt < ahead) {
    spawnKnife(obs, obs.nextKnifeAt + range(rng, -60, 160));
    obs.nextKnifeAt += stage.knifeEvery * 300 * range(rng, 0.8, 1.2);
  }
  // Corn: little clusters worth chasing.
  while (obs.nextCornAt < ahead) {
    spawnCorn(obs, obs.nextCornAt, rng);
    if (rng() < 0.5) spawnCorn(obs, obs.nextCornAt + 46, rng);
    obs.nextCornAt += range(rng, 420, 700);
  }
  // Feathers: rarer, they buy a dash.
  while (obs.nextFeatherAt < ahead) {
    spawnFeather(obs, obs.nextFeatherAt, rng);
    obs.nextFeatherAt += range(rng, 1500, 2400);
  }

  // Knives: warn, then fall, then stick in the dirt briefly.
  for (const k of obs.knives) {
    if (k.state === 'warn') {
      k.timer -= dt;
      if (k.timer <= 0) { k.state = 'fall'; k.y = -60; }
    } else if (k.state === 'fall') {
      k.y += KNIFE_FALL_SPEED * dt;
      if (k.y >= GROUND_Y - 74) { k.y = GROUND_Y - 74; k.state = 'stuck'; k.timer = 0.9; }
    } else {
      k.timer -= dt;
    }
  }

  // Drop anything far behind the turkey.
  const behind = turkeyX - 500;
  obs.ovens = obs.ovens.filter((o) => o.x + o.w > behind);
  obs.knives = obs.knives.filter((k) => k.x > behind && (k.state !== 'stuck' || k.timer > 0));
  obs.corns = obs.corns.filter((c) => !c.taken && c.x > behind);
  obs.feathers = obs.feathers.filter((f) => !f.taken && f.x > behind);
}

function boxOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

// Returns { oven: bool, knife: bool, corn: count, feather: count } for this frame.
export function checkHits(obs, tBox) {
  const out = { oven: false, knife: false, corn: 0, feather: 0 };
  for (const o of obs.ovens) {
    if (boxOverlap(tBox, { x: o.x - o.w / 2, y: GROUND_Y - o.h, w: o.w, h: o.h })) out.oven = true;
  }
  for (const k of obs.knives) {
    if (k.state === 'fall' || k.state === 'stuck') {
      if (boxOverlap(tBox, { x: k.x - 8, y: k.y, w: 16, h: 76 })) out.knife = true;
    }
  }
  for (const c of obs.corns) {
    if (!c.taken && Math.abs(c.x - (tBox.x + tBox.w / 2)) < 34 && Math.abs(c.y - (tBox.y + tBox.h / 2)) < 46) {
      c.taken = true;
      out.corn++;
    }
  }
  for (const f of obs.feathers) {
    if (!f.taken && Math.abs(f.x - (tBox.x + tBox.w / 2)) < 36 && Math.abs(f.y - (tBox.y + tBox.h / 2)) < 48) {
      f.taken = true;
      out.feather++;
    }
  }
  return out;
}

export function drawObstacles(ctx, obs, camX, time) {
  // Ovens: brick boxes with a glowing mouth and drifting smoke.
  for (const o of obs.ovens) {
    const sx = o.x - camX;
    if (sx < -160 || sx > 1440) continue;
    const glow = 0.6 + Math.sin(time * 5 + o.phase) * 0.4;
    ctx.fillStyle = PALETTE.ovenBrick;
    ctx.beginPath();
    ctx.roundRect(sx - o.w / 2, GROUND_Y - o.h, o.w, o.h, 10);
    ctx.fill();
    // Brick lines.
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 2;
    for (let r = 1; r < 4; r++) {
      ctx.beginPath();
      ctx.moveTo(sx - o.w / 2 + 6, GROUND_Y - o.h + r * 24);
      ctx.lineTo(sx + o.w / 2 - 6, GROUND_Y - o.h + r * 24);
      ctx.stroke();
    }
    // Chimney.
    ctx.fillStyle = '#6e3823';
    ctx.fillRect(sx + o.w / 2 - 26, GROUND_Y - o.h - 26, 20, 28);
    // Glowing mouth.
    ctx.fillStyle = PALETTE.ovenFire;
    ctx.globalAlpha = 0.55 + glow * 0.45;
    ctx.beginPath();
    ctx.ellipse(sx, GROUND_Y - 26, 30, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = PALETTE.ovenGlow;
    ctx.beginPath();
    ctx.ellipse(sx, GROUND_Y - 24, 18, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    // Smoke puffs rising from the chimney.
    ctx.fillStyle = 'rgba(220,210,200,0.35)';
    const sy = ((time * 30 + o.phase * 20) % 60);
    ctx.beginPath();
    ctx.arc(sx + o.w / 2 - 16, GROUND_Y - o.h - 30 - sy, 7 + sy * 0.12, 0, Math.PI * 2);
    ctx.fill();
    // Danger chevrons above the oven so it reads at a glance.
    ctx.fillStyle = PALETTE.danger;
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('▲ OVEN ▲', sx, GROUND_Y - o.h - 36);
  }

  // Knives: a dashed target while warning, a falling blade, then stuck in dirt.
  for (const k of obs.knives) {
    const sx = k.x - camX;
    if (sx < -80 || sx > 1360) continue;
    if (k.state === 'warn') {
      const pulse = 0.5 + Math.sin(time * 12) * 0.3;
      ctx.strokeStyle = `rgba(255,77,46,${pulse})`;
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.ellipse(sx, GROUND_Y - 4, 32, 9, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = `rgba(255,77,46,${pulse})`;
      ctx.font = 'bold 26px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', sx, GROUND_Y - 30);
    } else {
      // Blade: silver, glinting, handle up.
      ctx.save();
      ctx.translate(sx, k.y + 38);
      ctx.rotate(0.12);
      ctx.fillStyle = PALETTE.knife;
      ctx.beginPath();
      ctx.moveTo(-7, -38); ctx.lineTo(7, -38); ctx.lineTo(7, 18); ctx.lineTo(0, 38); ctx.lineTo(-7, 18);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = PALETTE.knifeEdge;
      ctx.fillRect(-7, -38, 3, 56);
      ctx.fillStyle = '#5a3a1a';
      ctx.fillRect(-9, -52, 18, 16);
      ctx.restore();
    }
  }

  // Corn: golden cobs with green husks.
  for (const c of obs.corns) {
    const sx = c.x - camX;
    if (sx < -40 || sx > 1320) continue;
    const bob = Math.sin(time * 4 + c.x * 0.05) * 3;
    ctx.fillStyle = PALETTE.corn;
    ctx.beginPath();
    ctx.ellipse(sx, c.y + bob, 10, 16, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3f7a2e';
    ctx.beginPath();
    ctx.moveTo(sx - 10, c.y + bob + 8); ctx.lineTo(sx, c.y + bob + 22); ctx.lineTo(sx + 10, c.y + bob + 8);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.ellipse(sx - 3, c.y + bob - 5, 3, 6, 0.15, 0, Math.PI * 2);
    ctx.fill();
  }

  // Feathers: soft white plumes that buy a dash.
  for (const f of obs.feathers) {
    const sx = f.x - camX;
    if (sx < -40 || sx > 1320) continue;
    const bob = Math.sin(time * 3 + f.phase) * 6;
    ctx.save();
    ctx.translate(sx, f.y + bob);
    ctx.rotate(Math.sin(time * 2 + f.phase) * 0.25);
    ctx.fillStyle = PALETTE.feather;
    ctx.beginPath();
    ctx.ellipse(0, 0, 8, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c9b98a';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(0, 16); ctx.stroke();
    ctx.restore();
  }
}
