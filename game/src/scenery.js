// Gobble Dash — one job: the farm at dusk, scrolling past in parallax layers.
// The farm changes with the run: farmyard, then the barn lane, then the kitchen
// approach, each with its own light. Decorations are a hash of their world
// segment, so the same stretch of farm always looks the same.

import { VIEW_W, VIEW_H, GROUND_Y, PALETTE } from './config.js';

function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function hexLerp(h1, h2, t) {
  const p = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const a = p(h1), b = p(h2);
  return `rgb(${Math.round(lerp(a[0], b[0], t))},${Math.round(lerp(a[1], b[1], t))},${Math.round(lerp(a[2], b[2], t))})`;
}

export function drawScenery(ctx, camX, meters, stageName, time) {
  const dusk = Math.min(1, meters / 1000); // the sky deepens as the run goes on
  const top = hexLerp(PALETTE.duskTop, PALETTE.nightTop, dusk);
  const mid = hexLerp(PALETTE.duskMid, PALETTE.nightMid, dusk);
  const low = hexLerp(PALETTE.duskLow, PALETTE.nightLow, dusk);

  // Sky.
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, top);
  sky.addColorStop(0.55, mid);
  sky.addColorStop(1, low);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y + 2);

  // Low sun, sinking as the run goes on.
  const sunX = VIEW_W * 0.78;
  const sunY = 150 + dusk * 130;
  const sun = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 120);
  sun.addColorStop(0, 'rgba(255,214,120,0.95)');
  sun.addColorStop(0.4, 'rgba(255,170,80,0.5)');
  sun.addColorStop(1, 'rgba(255,170,80,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(sunX - 130, sunY - 130, 260, 260);
  ctx.fillStyle = '#ffdf8a';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 42, 0, Math.PI * 2);
  ctx.fill();

  // Drifting clouds (two parallax layers).
  ctx.fillStyle = 'rgba(255,220,190,0.28)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 340 - camX * 0.12 + time * 6) % (VIEW_W + 400) + VIEW_W + 400) % (VIEW_W + 400) - 200;
    const cy = 70 + (i % 3) * 46;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 90, 20, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 50, cy + 8, 60, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Distant hills.
  ctx.fillStyle = 'rgba(90,42,60,0.55)';
  ctx.beginPath();
  ctx.moveTo(0, 470);
  for (let x = 0; x <= VIEW_W; x += 80) {
    ctx.lineTo(x, 470 - Math.sin((x + camX * 0.25) * 0.004) * 46 - 20);
  }
  ctx.lineTo(VIEW_W, GROUND_Y);
  ctx.lineTo(0, GROUND_Y);
  ctx.closePath();
  ctx.fill();

  // The big red barn, far behind, once per ~1600 px of world.
  const barnSeg = Math.floor((camX + 300) / 1600);
  for (let s = barnSeg - 1; s <= barnSeg + 1; s++) {
    const bx = s * 1600 + 500 - camX * 0.55;
    if (bx < -320 || bx > VIEW_W + 320) continue;
    ctx.fillStyle = PALETTE.barn;
    ctx.fillRect(bx, 400, 260, 170);
    ctx.fillStyle = PALETTE.barnRoof;
    ctx.beginPath();
    ctx.moveTo(bx - 14, 402); ctx.lineTo(bx + 130, 330); ctx.lineTo(bx + 274, 402);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f7e8c9';
    ctx.fillRect(bx + 105, 480, 50, 90);
    ctx.strokeStyle = '#7a2a1e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(bx + 105, 480); ctx.lineTo(bx + 155, 570);
    ctx.moveTo(bx + 155, 480); ctx.lineTo(bx + 105, 570);
    ctx.stroke();
    // Lit kitchen window glows warmer near the end of the run.
    ctx.fillStyle = dusk > 0.6 ? '#ffd23e' : '#5d3a1a';
    ctx.fillRect(bx + 30, 430, 34, 30);
    ctx.fillRect(bx + 196, 430, 34, 30);
  }

  // Ground: dirt with a grass strip on top.
  ctx.fillStyle = PALETTE.ground;
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = PALETTE.groundDark;
  ctx.fillRect(0, GROUND_Y + 34, VIEW_W, VIEW_H - GROUND_Y - 34);
  ctx.fillStyle = PALETTE.grass;
  ctx.fillRect(0, GROUND_Y, VIEW_W, 10);
  // Dirt speckles, fixed to the world.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let x = 0; x < VIEW_W; x += 46) {
    const wx = x + camX;
    const h = hash(Math.floor(wx / 46));
    ctx.fillRect(x + h * 30, GROUND_Y + 18 + h * 60, 5, 3);
  }

  // Fence posts, hay bales and pumpkins: one decoration per 260 px segment,
  // chosen by a hash so the farm is identical every time you pass it.
  const seg0 = Math.floor(camX / 260);
  for (let s = seg0; s <= seg0 + 6; s++) {
    const sx = s * 260 - camX + 60;
    if (sx < -120 || sx > VIEW_W + 120) continue;
    const h = hash(s);
    // Fence rail along the back of the ground.
    ctx.fillStyle = PALETTE.fence;
    ctx.fillRect(sx - 8, GROUND_Y - 46, 14, 46);
    ctx.fillRect(sx - 8, GROUND_Y - 46, 260, 7);
    ctx.fillRect(sx - 8, GROUND_Y - 26, 260, 7);
    if (h < 0.3) {
      // Hay bale.
      ctx.fillStyle = PALETTE.hay;
      ctx.beginPath();
      ctx.arc(sx + 130, GROUND_Y - 22, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b8812a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sx + 130, GROUND_Y - 22, 18, 0, Math.PI * 2);
      ctx.stroke();
    } else if (h < 0.55) {
      // Pumpkin pair.
      for (const px of [sx + 110, sx + 150]) {
        ctx.fillStyle = PALETTE.pumpkin;
        ctx.beginPath();
        ctx.ellipse(px, GROUND_Y - 12, 18, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#3f7a2e';
        ctx.fillRect(px - 2, GROUND_Y - 30, 4, 8);
      }
    }
  }

  // Falling leaves, drifting down across the screen.
  for (let i = 0; i < 14; i++) {
    const lx = ((i * 173 + time * (14 + (i % 3) * 6) - camX * 0.35) % (VIEW_W + 60) + VIEW_W + 60) % (VIEW_W + 60) - 30;
    const ly = ((i * 97 + time * (26 + (i % 4) * 8)) % (VIEW_H + 40)) - 20;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(Math.sin(time * 2 + i) * 0.8);
    ctx.fillStyle = i % 2 ? PALETTE.leaf1 : PALETTE.leaf2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Stage banner area is drawn by render.js; the scenery only sets the mood.
}
