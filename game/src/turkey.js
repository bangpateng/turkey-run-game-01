// Gobble Dash — one job: the player turkey: its physics, its jumps, its drawing.
// The turkey is drawn with canvas paths only — no image files.

import {
  GRAVITY, JUMP_VEL, DOUBLE_JUMP_VEL, TURKEY_MIN_DX, TURKEY_MAX_DX,
  GROUND_Y, PALETTE,
} from './config.js';

export function createTurkey() {
  return {
    dx: 0,            // screen drift from home spot (-120..170)
    yOff: 0,          // height above the ground (px)
    vy: 0,            // vertical velocity
    jumps: 0,         // jumps used since leaving the ground
    runPhase: 0,      // leg/wing animation clock
    stumble: 0,       // seconds the turkey cannot move
    invuln: 0,        // seconds of blinking safety
    dash: 0,          // seconds of dash remaining
  };
}

export function turkeyBox(t) {
  return {
    x: t.x - 26, y: GROUND_Y - 72 - t.yOff,
    w: 52, h: 72,
  };
}

export function updateTurkey(t, dt, input, running) {
  if (t.stumble > 0) t.stumble -= dt;
  if (t.invuln > 0) t.invuln -= dt;
  if (t.dash > 0) t.dash -= dt;
  if (!running) return;

  t.runPhase += dt * (t.dash > 0 ? 22 : 13);

  // Left / Right drift: the player steers a little while the world scrolls.
  const left = input.isHeld('arrowleft', 'a');
  const right = input.isHeld('arrowright', 'd');
  if (t.stumble <= 0) {
    if (left) t.dx -= 340 * dt;
    if (right) t.dx += 340 * dt;
    t.dx = Math.max(TURKEY_MIN_DX, Math.min(TURKEY_MAX_DX, t.dx));
  }

  // Jump, with one air jump. Returns 'jump' | 'double' | null for sound.
  let jumped = null;
  if (input.takePress(' ', 'arrowup', 'w')) {
    if (t.yOff <= 0.5) {
      t.vy = JUMP_VEL;
      t.jumps = 1;
      jumped = 'jump';
    } else if (t.jumps < 2) {
      t.vy = DOUBLE_JUMP_VEL;
      t.jumps = 2;
      jumped = 'double';
    }
  }

  t.vy += GRAVITY * dt;
  t.yOff += -t.vy * dt;
  if (t.yOff <= 0) {
    t.yOff = 0;
    t.vy = 0;
    t.jumps = 0;
  }
  return jumped;
}

export function drawTurkey(ctx, t, screenX, time) {
  const x = screenX;
  const y = GROUND_Y - t.yOff;
  const blink = t.invuln > 0 && Math.floor(time * 14) % 2 === 0;
  const air = t.yOff > 2;
  const legSwing = Math.sin(t.runPhase) * (air ? 0.3 : 1);
  const wingFlap = air ? Math.sin(t.runPhase * 1.6) * 0.9 : Math.sin(t.runPhase) * 0.25;

  ctx.save();
  ctx.translate(x, y);
  if (blink) ctx.globalAlpha = 0.35;

  // Shadow on the ground (shrinks as the turkey rises).
  const shScale = Math.max(0.35, 1 - t.yOff / 260);
  ctx.fillStyle = 'rgba(43,26,18,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 34 * shScale, 7 * shScale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tail fan: five feathers fanning up and back.
  ctx.fillStyle = PALETTE.turkeyTail;
  for (let i = -2; i <= 2; i++) {
    const ang = -Math.PI / 2 + i * 0.32;
    ctx.save();
    ctx.rotate(ang + 0.5);
    ctx.beginPath();
    ctx.ellipse(-34, 0, 26, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = PALETTE.turkeyWing;
  for (let i = -2; i <= 2; i++) {
    const ang = -Math.PI / 2 + i * 0.32;
    ctx.save();
    ctx.rotate(ang + 0.5);
    ctx.beginPath();
    ctx.ellipse(-30, 0, 20, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Legs: two thin struts, alternating while running, tucked while airborne.
  ctx.strokeStyle = '#e8862a';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  const legA = air ? 10 : legSwing * 12;
  const legB = air ? -6 : -legSwing * 12;
  ctx.beginPath(); ctx.moveTo(-8, -14); ctx.lineTo(-8 + legA, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8, -14); ctx.lineTo(8 + legB, 0); ctx.stroke();
  // Feet.
  ctx.beginPath(); ctx.moveTo(-8 + legA - 6, 0); ctx.lineTo(-8 + legA + 8, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8 + legB - 6, 0); ctx.lineTo(8 + legB + 8, 0); ctx.stroke();

  // Body: a plump ellipse, tilted forward while running.
  ctx.save();
  ctx.rotate(air ? -0.12 : 0.06);
  ctx.fillStyle = PALETTE.turkeyBody;
  ctx.beginPath();
  ctx.ellipse(0, -38, 30, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  // Belly highlight.
  ctx.fillStyle = '#a06a35';
  ctx.beginPath();
  ctx.ellipse(4, -32, 20, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wing: flaps when airborne, tucked while running.
  ctx.save();
  ctx.translate(-4, -40);
  ctx.rotate(-0.5 + wingFlap * 0.5);
  ctx.fillStyle = PALETTE.turkeyWing;
  ctx.beginPath();
  ctx.ellipse(-6, 0, 20, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.restore();

  // Head: round, perched high at the front, with beak and wattle.
  ctx.fillStyle = PALETTE.turkeyHead;
  ctx.beginPath();
  ctx.arc(24, -72, 14, 0, Math.PI * 2);
  ctx.fill();
  // Beak.
  ctx.fillStyle = PALETTE.turkeyBeak;
  ctx.beginPath();
  ctx.moveTo(34, -76); ctx.lineTo(48, -70); ctx.lineTo(34, -66);
  ctx.closePath(); ctx.fill();
  // Wattle: the red drop under the beak.
  ctx.fillStyle = PALETTE.turkeyWattle;
  ctx.beginPath();
  ctx.ellipse(36, -62, 4, 8, 0.2, 0, Math.PI * 2);
  ctx.fill();
  // Eye: wide and worried.
  ctx.fillStyle = '#1c1c1c';
  ctx.beginPath();
  ctx.arc(28, -76, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(29, -77, 1.2, 0, Math.PI * 2);
  ctx.fill();
  // A little red head crest.
  ctx.fillStyle = PALETTE.turkeyWattle;
  ctx.beginPath();
  ctx.ellipse(22, -86, 6, 4, -0.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
