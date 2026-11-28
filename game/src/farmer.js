// Gobble Dash — one job: the farmer who chases the turkey.
// He runs behind the player; how close he gets is the game's tension.

import { GROUND_Y, PALETTE, FARMER_WARN_GAP } from './config.js';

export function createFarmer() {
  return {
    x: -260,          // world position (behind the turkey)
    runPhase: 0,
    grab: false,      // arms reach forward when very close
  };
}

// The farmer's own speed: a little slower than a good run, a little faster
// than a slow one, so dawdling gets you caught and sprinting pulls away.
export function farmerSpeed(meters, stage, gap, stumbling) {
  const base = 252 + (meters / 1000) * 60 + stage.farmerBoost;
  let speed = base;
  if (gap > 600) speed += 45;       // he hurries when left far behind
  if (stumbling) speed += 90;       // he closes in while the turkey stumbles
  return speed;
}

export function updateFarmer(f, dt, speed, gap) {
  f.x += speed * dt;
  f.runPhase += dt * 11;
  f.grab = gap < FARMER_WARN_GAP;
}

export function drawFarmer(ctx, f, screenX, time) {
  const x = screenX;
  const y = GROUND_Y;
  const swing = Math.sin(f.runPhase);
  const lean = f.grab ? 0.28 : 0.14;

  ctx.save();
  ctx.translate(x, y);

  // Shadow.
  ctx.fillStyle = 'rgba(43,26,18,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 30, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(lean);
  // Legs: overalls, pumping.
  ctx.strokeStyle = PALETTE.farmerOveralls;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-6, -52); ctx.lineTo(-6 + swing * 14, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6, -52); ctx.lineTo(6 - swing * 14, 0); ctx.stroke();
  // Boots.
  ctx.fillStyle = '#4a2f1a';
  ctx.fillRect(-14 + swing * 14, -6, 16, 7);
  ctx.fillRect(-2 - swing * 14, -6, 16, 7);

  // Body: shirt + overalls.
  ctx.fillStyle = PALETTE.farmerShirt;
  ctx.beginPath();
  ctx.ellipse(0, -72, 24, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.farmerOveralls;
  ctx.fillRect(-20, -78, 40, 30);
  // Overall straps.
  ctx.fillStyle = PALETTE.farmerOveralls;
  ctx.fillRect(-14, -96, 7, 20);
  ctx.fillRect(7, -96, 7, 20);

  // Arms: pumping at the sides, or reaching forward when grabbing.
  ctx.strokeStyle = PALETTE.farmerShirt;
  ctx.lineWidth = 8;
  if (f.grab) {
    ctx.beginPath(); ctx.moveTo(14, -84); ctx.lineTo(44, -76); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(14, -72); ctx.lineTo(42, -62); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.moveTo(-16, -84); ctx.lineTo(-30, -66 + swing * 8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(16, -84); ctx.lineTo(30, -66 - swing * 8); ctx.stroke();
  }

  // Head + straw hat.
  ctx.fillStyle = PALETTE.farmerSkin;
  ctx.beginPath();
  ctx.arc(4, -108, 15, 0, Math.PI * 2);
  ctx.fill();
  // Angry brows + moustache.
  ctx.strokeStyle = '#3a2415';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(12, -114); ctx.lineTo(20, -110); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-4, -114); ctx.lineTo(4, -110); ctx.stroke();
  ctx.fillStyle = '#3a2415';
  ctx.beginPath();
  ctx.ellipse(12, -100, 9, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Eyes.
  ctx.fillStyle = '#1c1c1c';
  ctx.beginPath(); ctx.arc(14, -110, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(2, -110, 2.4, 0, Math.PI * 2); ctx.fill();
  // Straw hat: wide brim + dome.
  ctx.fillStyle = PALETTE.farmerHat;
  ctx.beginPath();
  ctx.ellipse(4, -118, 30, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(4, -124, 15, 10, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(-11, -122, 30, 4);

  // Pitchfork, carried over the shoulder.
  ctx.strokeStyle = '#7a5a33';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-24, -40); ctx.lineTo(-40, -128); ctx.stroke();
  ctx.strokeStyle = '#c8ccd2';
  ctx.lineWidth = 3;
  for (const off of [-6, 0, 6]) {
    ctx.beginPath(); ctx.moveTo(-40 + off, -128); ctx.lineTo(-40 + off, -142); ctx.stroke();
  }

  ctx.restore();
}
