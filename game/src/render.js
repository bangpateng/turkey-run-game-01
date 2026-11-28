// Gobble Dash — one job: everything drawn on top of the world:
// the HUD, the title screen, the end screens, the pause overlay and warnings.

import { VIEW_W, VIEW_H, GROUND_Y, PALETTE, FARMER_WARN_GAP } from './config.js';
import { drawTurkey } from './turkey.js';
import { drawFarmer } from './farmer.js';

function text(ctx, s, x, y, size, color, align = 'left', outline = true) {
  ctx.font = `bold ${size}px sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  if (outline) {
    ctx.lineWidth = Math.max(3, size / 7);
    ctx.strokeStyle = 'rgba(43,26,18,0.9)';
    ctx.strokeText(s, x, y);
  }
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

function heart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-9, -3, -5, -10, 0, -5);
  ctx.bezierCurveTo(5, -10, 9, -3, 0, 5);
  ctx.closePath();
  ctx.fillStyle = filled ? '#ff4d5e' : 'rgba(255,255,255,0.25)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(43,26,18,0.8)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

function featherIcon(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.4);
  ctx.fillStyle = filled ? '#fff3d6' : 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 0, size * 0.32, size * 0.7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c9b98a';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.6);
  ctx.lineTo(0, size * 0.6);
  ctx.stroke();
  ctx.restore();
}

export function drawHUD(ctx, g, time) {
  // Top bar.
  ctx.fillStyle = PALETTE.hudBg;
  ctx.beginPath();
  ctx.roundRect(14, 12, 560, 64, 12);
  ctx.fill();
  text(ctx, 'SCORE', 30, 38, 17, PALETTE.hudAccent);
  text(ctx, String(Math.floor(g.score)), 30, 64, 26, PALETTE.hudText);
  text(ctx, 'DISTANCE', 210, 38, 17, PALETTE.hudAccent);
  text(ctx, `${Math.floor(g.meters)} m / 1000 m`, 210, 64, 26, PALETTE.hudText);
  text(ctx, g.stage.name, 430, 38, 17, PALETTE.hudAccent);
  text(ctx, g.state === 'playing' ? 'RUN!' : g.state.toUpperCase(), 430, 64, 26, PALETTE.hudText);

  // Lives + dashes, top right.
  ctx.fillStyle = PALETTE.hudBg;
  ctx.beginPath();
  ctx.roundRect(VIEW_W - 250, 12, 236, 64, 12);
  ctx.fill();
  text(ctx, 'LIVES', VIEW_W - 234, 38, 17, PALETTE.hudAccent);
  for (let i = 0; i < 3; i++) heart(ctx, VIEW_W - 216 + i * 30, 56, 20, i < g.lives);
  text(ctx, 'DASH', VIEW_W - 118, 38, 17, PALETTE.hudAccent);
  for (let i = 0; i < 3; i++) featherIcon(ctx, VIEW_W - 100 + i * 26, 56, 15, i < g.dashes);

  // Farmer gap meter, bottom centre: the turkey at the right, the farmer closing in.
  const gap = Math.max(0, Math.min(700, g.gap));
  const frac = gap / 700;
  const bx = VIEW_W / 2 - 260;
  const bw = 520;
  const by = VIEW_H - 44;
  ctx.fillStyle = PALETTE.hudBg;
  ctx.beginPath();
  ctx.roundRect(bx - 14, by - 26, bw + 28, 44, 12);
  ctx.fill();
  text(ctx, 'FARMER', bx - 8, by + 4, 16, gap < FARMER_WARN_GAP ? PALETTE.danger : PALETTE.hudText, 'right');
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.roundRect(bx, by - 8, bw, 12, 6);
  ctx.fill();
  ctx.fillStyle = gap < FARMER_WARN_GAP ? PALETTE.danger : PALETTE.ok;
  ctx.beginPath();
  ctx.roundRect(bx, by - 8, bw * frac, 12, 6);
  ctx.fill();
  // Farmer dot (left) and turkey dot (right) on the meter.
  ctx.fillStyle = '#3e6b8e';
  ctx.beginPath();
  ctx.arc(bx + 6, by - 2, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.turkeyBody;
  ctx.beginPath();
  ctx.arc(bx + bw - 6, by - 2, 7, 0, Math.PI * 2);
  ctx.fill();
  if (gap < FARMER_WARN_GAP && g.state === 'playing') {
    const blink = Math.floor(time * 6) % 2 === 0;
    if (blink) text(ctx, "HE'S RIGHT BEHIND YOU!", VIEW_W / 2, by - 40, 24, PALETTE.danger, 'center');
  }

  // Stage banner, fading after a stage change.
  if (g.banner > 0) {
    ctx.globalAlpha = Math.min(1, g.banner);
    text(ctx, g.stage.name, VIEW_W / 2, 170, 54, PALETTE.hudAccent, 'center');
    ctx.globalAlpha = 1;
  }

  // Controls reminder, small.
  text(ctx, 'SPACE jump ×2 · SHIFT dash · P pause · M mute', VIEW_W - 16, VIEW_H - 12, 14, 'rgba(255,243,214,0.75)', 'right', false);
}

export function drawDangerVignette(ctx, gap, time) {
  if (gap >= FARMER_WARN_GAP) return;
  const pulse = 0.25 + Math.sin(time * 8) * 0.1;
  const grad = ctx.createLinearGradient(0, 0, 90, 0);
  grad.addColorStop(0, `rgba(255,40,20,${pulse})`);
  grad.addColorStop(1, 'rgba(255,40,20,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 90, VIEW_H);
}

export function drawTitle(ctx, time) {
  ctx.fillStyle = 'rgba(43,26,18,0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // The two rivals, posed.
  drawTurkey(ctx, { yOff: 0, invuln: 0, runPhase: time * 13, stumble: 0, dash: 0 }, 430, time);
  drawFarmer(ctx, { runPhase: time * 11, grab: false }, 860, time);
  text(ctx, 'VS', 645, 560, 40, PALETTE.hudAccent, 'center');

  text(ctx, 'GOBBLE DASH', VIEW_W / 2, 150, 96, '#ffd23e', 'center');
  text(ctx, 'THANKSGIVING ESCAPE', VIEW_W / 2, 205, 34, '#fff3d6', 'center');
  text(ctx, 'Outrun the farmer. Dodge the oven and the carving knife.', VIEW_W / 2, 280, 26, '#fff3d6', 'center');
  text(ctx, 'Escape 1000 m before he grabs you — corn scores, feathers dash.', VIEW_W / 2, 316, 22, '#ffd9a0', 'center');

  text(ctx, '← →  steer      SPACE  jump (twice!)      SHIFT  dash', VIEW_W / 2, 640, 22, '#fff3d6', 'center');
  const blink = Math.floor(time * 2) % 2 === 0;
  if (blink) text(ctx, 'PRESS SPACE OR CLICK TO START', VIEW_W / 2, 690, 28, '#ffd23e', 'center');
}

export function drawEnd(ctx, g) {
  const won = g.state === 'escaped';
  ctx.fillStyle = won ? 'rgba(60,40,10,0.55)' : 'rgba(40,10,10,0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  text(ctx, won ? 'ESCAPED!' : 'CAUGHT!', VIEW_W / 2, 190, 96, won ? '#ffd23e' : '#ff4d2e', 'center');
  text(
    ctx,
    won ? 'You made it past the farm — no Thanksgiving dinner today!'
        : g.catchReason === 'farmer' ? 'The farmer grabbed you by the drumstick.'
        : 'Too many hits — the farmer caught up while you stumbled.',
    VIEW_W / 2, 245, 24, '#fff3d6', 'center',
  );

  const lines = [
    ['SCORE', String(g.score)],
    ['DISTANCE', `${Math.floor(g.meters)} m`],
    ['TIME', `${g.runTime.toFixed(1)} s`],
    ['CORN', String(g.cornCount)],
    ['LIVES LEFT', String(g.lives)],
  ];
  let y = 320;
  for (const [label, value] of lines) {
    text(ctx, label, VIEW_W / 2 - 130, y, 24, PALETTE.hudAccent, 'left');
    text(ctx, value, VIEW_W / 2 + 130, y, 24, PALETTE.hudText, 'right');
    y += 42;
  }

  const blink = Math.floor(g.time * 2) % 2 === 0;
  if (blink) text(ctx, 'PRESS R OR CLICK TO RUN AGAIN', VIEW_W / 2, 610, 28, '#ffd23e', 'center');
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(43,26,18,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, 'PAUSED', VIEW_W / 2, 330, 72, '#fff3d6', 'center');
  text(ctx, 'Press P to keep running', VIEW_W / 2, 390, 26, '#ffd9a0', 'center');
}
