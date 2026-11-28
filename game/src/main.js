// Gobble Dash — one job: the game loop and the state machine.
// Title -> playing -> paused / caught / escaped, plus the screenshot states
// (?shot=title|play|escape|end) and a headless self-test (?selftest=1).

import {
  VIEW_W, VIEW_H, GROUND_Y, TURKEY_X, BASE_SCROLL, MIN_SCROLL, MAX_SCROLL,
  SCROLL_ACCEL, STUMBLE_TIME, INVULN_TIME, DASH_TIME, DASH_SPEED, DASH_PUSH,
  MAX_DASHES, ESCAPE_METERS, START_LIVES, START_DASHES, CORN_SCORE,
  FEATHER_SCORE, ESCAPE_BONUS, LIFE_BONUS, FARMER_CATCH_GAP, OVEN_W, OVEN_H,
  stageFor,
} from './config.js';
import { makeRng } from './rng.js';
import * as input from './input.js';
import * as audio from './audio.js';
import { createTurkey, updateTurkey, drawTurkey } from './turkey.js';
import { createFarmer, farmerSpeed, updateFarmer, drawFarmer } from './farmer.js';
import { createObstacles, updateObstacles, checkHits, drawObstacles } from './obstacles.js';
import { drawScenery } from './scenery.js';
import { drawHUD, drawDangerVignette, drawTitle, drawEnd, drawPaused } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function newGame(seed) {
  const turkey = createTurkey();
  turkey.x = 0;
  const farmer = createFarmer();
  farmer.x = -500;
  return {
    state: 'title',
    time: 0,
    runTime: 0,
    turkey,
    farmer,
    obs: createObstacles(),
    camX: -TURKEY_X,
    meters: 0,
    score: 0,
    lives: START_LIVES,
    dashes: START_DASHES,
    scrollSpeed: 0,
    rng: makeRng(seed),
    stage: stageFor(0),
    gap: 500,
    banner: 0,
    catchReason: '',
    cornCount: 0,
    featherCount: 0,
    dustTimer: 0,
  };
}

function startGame(g, seed) {
  const fresh = newGame(seed);
  Object.assign(g, fresh);
  g.state = 'playing';
  g.farmer.x = -500;
}

function doDash(g) {
  if (g.dashes <= 0 || g.state !== 'playing' || g.turkey.stumble > 0) return false;
  g.dashes -= 1;
  g.turkey.dash = DASH_TIME;
  g.farmer.x -= DASH_PUSH;
  g.gap = (g.turkey.x + g.turkey.dx) - g.farmer.x;
  audio.sfxDash();
  return true;
}

function endRun(g, state, reason) {
  g.state = state;
  g.catchReason = reason;
  if (state === 'escaped') {
    g.score += ESCAPE_BONUS + g.lives * LIFE_BONUS;
    audio.sfxEscape();
  } else {
    audio.sfxCaught();
  }
}

function step(g, dt) {
  g.time += dt;
  if (g.state !== 'playing') return;

  g.runTime += dt;
  const t = g.turkey;

  if (input.takePress('shift')) doDash(g);
  if (input.takePress('m')) audio.toggleMute();
  if (input.takePress('p')) { g.state = 'paused'; return; }

  // Scroll speed: the player steers, a stumble stops the turkey cold.
  let target;
  if (t.stumble > 0) target = 0;
  else if (t.dash > 0) target = DASH_SPEED;
  else if (input.isHeld('arrowleft', 'a')) target = MIN_SCROLL;
  else if (input.isHeld('arrowright', 'd')) target = MAX_SCROLL;
  else target = BASE_SCROLL;
  const diff = target - g.scrollSpeed;
  const stepSpeed = SCROLL_ACCEL * dt;
  g.scrollSpeed += Math.abs(diff) <= stepSpeed ? diff : Math.sign(diff) * stepSpeed;

  const jumped = updateTurkey(t, dt, input, true);
  if (jumped === 'jump') audio.sfxJump();
  if (jumped === 'double') audio.sfxDoubleJump();

  t.x += g.scrollSpeed * dt;
  g.meters = (t.x + t.dx) / 10;
  g.camX = t.x - TURKEY_X;

  const stage = stageFor(g.meters);
  if (stage.name !== g.stage.name) {
    g.stage = stage;
    g.banner = 2.2;
  }
  if (g.banner > 0) g.banner -= dt;

  const fSpeed = farmerSpeed(g.meters, g.stage, g.gap, t.stumble > 0);
  updateFarmer(g.farmer, dt, fSpeed, g.gap);
  g.gap = (t.x + t.dx) - g.farmer.x;

  updateObstacles(g.obs, dt, t.x + t.dx, g.meters, g.stage, g.rng);

  const box = { x: t.x + t.dx - 26, y: GROUND_Y - 72 - t.yOff, w: 52, h: 72 };
  const hits = checkHits(g.obs, box);
  if ((hits.oven || hits.knife) && t.invuln <= 0) {
    g.lives -= 1;
    t.stumble = STUMBLE_TIME;
    t.invuln = INVULN_TIME;
    audio.sfxHit();
    if (g.lives <= 0) { endRun(g, 'caught', 'hits'); return; }
  }
  if (hits.corn > 0) {
    g.score += CORN_SCORE * hits.corn;
    g.cornCount += hits.corn;
    audio.sfxPickup();
  }
  if (hits.feather > 0) {
    g.dashes = Math.min(MAX_DASHES, g.dashes + hits.feather);
    g.score += FEATHER_SCORE * hits.feather;
    g.featherCount += hits.feather;
    audio.sfxFeather();
  }
  g.score += g.scrollSpeed * dt * 0.1;

  if (g.gap < FARMER_CATCH_GAP) { endRun(g, 'caught', 'farmer'); return; }
  if (g.meters >= ESCAPE_METERS) { endRun(g, 'escaped', ''); return; }

  // Dust puffs at the turkey's feet while it runs on the ground.
  g.dustTimer -= dt;
  if (t.yOff <= 0 && g.scrollSpeed > 50 && g.dustTimer <= 0) {
    g.dustTimer = 0.09;
  }
}

function render(g) {
  const t = g.turkey;
  drawScenery(ctx, g.camX, g.meters, g.stage.name, g.time);
  drawObstacles(ctx, g.obs, g.camX, g.time);

  const farmerScreenX = g.farmer.x - g.camX;
  if (farmerScreenX > -140 && farmerScreenX < VIEW_W + 140) {
    drawFarmer(ctx, g.farmer, farmerScreenX, g.time);
  }
  // On the title screen the posed turkey in drawTitle is the art; the game
  // turkey would double it, so it is drawn only once play has begun.
  if (g.state !== 'title') drawTurkey(ctx, t, TURKEY_X + t.dx, g.time);

  if (g.state === 'playing' || g.state === 'paused') {
    drawDangerVignette(ctx, g.gap, g.time);
    drawHUD(ctx, g, g.time);
  }
  if (g.state === 'title') drawTitle(ctx, g.time);
  if (g.state === 'caught' || g.state === 'escaped') drawEnd(ctx, g);
  if (g.state === 'paused') drawPaused(ctx);
}

function handleMenus(g) {
  if (g.state === 'title') {
    if (input.takePress(' ', 'enter') || input.takeClick()) {
      audio.sfxClick();
      startGame(g, (Date.now() % 2147483647) || 7);
    }
    if (input.takePress('m')) audio.toggleMute();
    return;
  }
  if (g.state === 'paused') {
    if (input.takePress('p') || input.takeClick()) g.state = 'playing';
    return;
  }
  if (g.state === 'caught' || g.state === 'escaped') {
    if (input.takePress('r', 'enter', ' ') || input.takeClick()) {
      audio.sfxClick();
      startGame(g, (Date.now() % 2147483647) || 7);
    }
  }
}

let last = 0;
function loop(g, now) {
  const dt = Math.min(0.033, Math.max(0.001, (now - last) / 1000 || 0.016));
  last = now;
  handleMenus(g);
  step(g, dt);
  render(g);
  input.endFrame();
  requestAnimationFrame((n) => loop(g, n));
}

// ---- Screenshot states: deterministic setups, drawn once, no loop. ----
function applyShot(g, name) {
  if (name === 'title') {
    g.state = 'title';
    g.time = 3.2;
    return;
  }
  if (name === 'play') {
    startGame(g, 1337);
    g.turkey.x = 4200;                 // 420 m, mid-run in the barn lane
    g.meters = 420;
    g.stage = stageFor(420);
    g.camX = g.turkey.x - TURKEY_X;
    g.score = 3150;
    g.lives = 3;
    g.dashes = 2;
    g.gap = 140;                       // the farmer is right behind
    g.farmer.x = g.turkey.x - 140;
    g.farmer.grab = true;
    g.obs.ovens.push({ x: g.turkey.x + 430, w: OVEN_W, h: OVEN_H, phase: 0.7 });
    g.obs.knives.push({ x: g.turkey.x + 700, y: -60, state: 'warn', timer: 0.6 });
    g.obs.corns.push({ x: g.turkey.x + 180, y: GROUND_Y - 20, taken: false });
    g.obs.corns.push({ x: g.turkey.x + 226, y: GROUND_Y - 20, taken: false });
    g.obs.feathers.push({ x: g.turkey.x + 560, y: GROUND_Y - 130, taken: false, phase: 1.2 });
    g.time = 5.0;
    return;
  }
  if (name === 'escape') {
    startGame(g, 1337);
    g.turkey.x = 9850;                 // 985 m, almost home
    g.turkey.yOff = 95;                // mid-jump over the oven
    g.meters = 985;
    g.stage = stageFor(985);
    g.camX = g.turkey.x - TURKEY_X;
    g.score = 9800;
    g.lives = 2;
    g.dashes = 1;
    g.gap = 520;
    g.farmer.x = g.turkey.x - 520;
    g.obs.ovens.push({ x: g.turkey.x + 10, w: OVEN_W, h: OVEN_H, phase: 2.1 });
    g.banner = 2;
    g.time = 8.0;
    return;
  }
  if (name === 'end') {
    startGame(g, 1337);
    g.turkey.x = 10000;
    g.meters = 1000;
    g.score = 12450;
    g.lives = 2;
    g.runTime = 58.3;
    g.cornCount = 24;
    g.state = 'escaped';
    g.catchReason = '';
    g.time = 1.0;
  }
}

// ---- Headless self-test: drives the real step() with scripted setups. ----
function runSelfTest() {
  const results = [];
  const assert = (cond, msg) => { if (!cond) throw new Error(msg); };
  const check = (name, fn) => {
    try { fn(); results.push(`${name}: PASS`); }
    catch (e) { results.push(`${name}: FAIL (${e.message})`); }
  };
  const g = newGame(11);

  check('title-to-start', () => {
    assert(g.state === 'title', 'starts on title');
    startGame(g, 11);
    assert(g.state === 'playing' && g.lives === 3 && g.score === 0, 'start resets');
  });
  check('run-300-frames', () => {
    for (let i = 0; i < 300; i++) step(g, 1 / 60);
    assert(g.state === 'playing', 'still playing, got ' + g.state);
    assert(g.meters > 40, 'meters moved: ' + g.meters.toFixed(1));
    assert(g.score > 0, 'score moved');
  });
  check('knife-hit-costs-life', () => {
    const lives = g.lives;
    g.turkey.invuln = 0; // a hit during the passive run may still be blinking
    g.obs.knives.push({ x: g.turkey.x + g.turkey.dx, y: GROUND_Y - 74, state: 'stuck', timer: 5 });
    step(g, 1 / 60);
    assert(g.lives === lives - 1, `lives ${lives} -> ${g.lives}`);
    assert(g.turkey.invuln > 0, 'invuln set');
  });
  check('farmer-catch', () => {
    startGame(g, 12);
    g.farmer.x = g.turkey.x + g.turkey.dx - 10;
    step(g, 1 / 60);
    assert(g.state === 'caught', 'state ' + g.state);
  });
  check('restart-resets', () => {
    startGame(g, 13);
    assert(g.state === 'playing' && g.lives === 3 && g.score === 0, 'reset clean');
  });
  check('escape-at-1000m', () => {
    g.turkey.x = 9999;
    // Teleporting far ahead must not spawn a wall of obstacles on the turkey.
    g.obs.ovens = []; g.obs.knives = []; g.obs.corns = []; g.obs.feathers = [];
    g.obs.nextOvenAt = 12000; g.obs.nextKnifeAt = 12000;
    g.obs.nextCornAt = 12000; g.obs.nextFeatherAt = 12000;
    for (let i = 0; i < 10 && g.state === 'playing'; i++) step(g, 1 / 60);
    assert(g.state === 'escaped', 'state ' + g.state);
  });
  check('oven-hit-costs-life', () => {
    startGame(g, 14);
    const lives = g.lives;
    g.obs.ovens.push({ x: g.turkey.x + g.turkey.dx, w: OVEN_W, h: OVEN_H, phase: 0 });
    step(g, 1 / 60);
    assert(g.lives === lives - 1, `lives ${lives} -> ${g.lives}`);
  });
  check('corn-pickup-scores', () => {
    startGame(g, 15);
    const before = g.score;
    g.obs.corns.push({ x: g.turkey.x + g.turkey.dx, y: GROUND_Y - 36, taken: false });
    step(g, 1 / 60);
    assert(g.score > before, `score ${before} -> ${g.score}`);
  });
  check('dash-pushes-farmer', () => {
    startGame(g, 16);
    g.dashes = 1;
    const fx = g.farmer.x;
    const ok = doDash(g);
    assert(ok, 'dash fired');
    assert(g.dashes === 0, 'dash spent');
    assert(g.farmer.x === fx - DASH_PUSH, 'farmer pushed back');
  });

  const passed = results.filter((r) => r.includes('PASS')).length;
  const summary = `SELFTEST ${passed}/${results.length} — ${results.join(' | ')}`;
  const div = document.getElementById('selftest');
  div.style.display = 'block';
  div.textContent = summary;
  document.title = `SELFTEST ${passed === results.length ? 'PASS' : 'FAIL'} ${passed}/${results.length}`;
}

// ---- Boot. ----
const params = new URLSearchParams(window.location.search);
const game = newGame((Date.now() % 2147483647) || 7);
input.initInput(canvas, () => audio.initAudio());

if (params.get('selftest') === '1') {
  runSelfTest();
} else if (params.get('shot')) {
  applyShot(game, params.get('shot'));
  render(game);
  document.title = `shot:${params.get('shot')}`;
} else {
  requestAnimationFrame((n) => { last = n; loop(game, n); });
}
