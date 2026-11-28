// Gobble Dash — one job: keyboard + mouse input, edge-triggered presses.

// Keys currently held, and keys pressed since the last frame (consumed by takePress).
const held = new Set();
const pressed = new Set();
let clickX = -1;
let clickY = -1;
let clicked = false;
let anyGesture = false;

const GAME_KEYS = ['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' ', 'a', 'd', 'w', 's', 'enter', 'r', 'p', 'm', 'shift'];

export function initInput(canvas, onGesture) {
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (GAME_KEYS.includes(k)) e.preventDefault();
    if (!e.repeat) pressed.add(k);
    held.add(k);
    anyGesture = true;
    onGesture();
  });
  window.addEventListener('keyup', (e) => {
    held.delete(e.key.toLowerCase());
  });
  canvas.addEventListener('pointerdown', (e) => {
    const r = canvas.getBoundingClientRect();
    clickX = (e.clientX - r.left) * (canvas.width / r.width);
    clickY = (e.clientY - r.top) * (canvas.height / r.height);
    clicked = true;
    anyGesture = true;
    onGesture();
  });
  window.addEventListener('blur', () => held.clear());
}

export function isHeld(...keys) {
  return keys.some((k) => held.has(k));
}

// True once for the frame the key went down; consumed by the caller.
export function takePress(...keys) {
  for (const k of keys) {
    if (pressed.has(k)) { pressed.delete(k); return true; }
  }
  return false;
}

export function endFrame() {
  pressed.clear();
  clicked = false;
}

export function takeClick() {
  if (!clicked) return null;
  clicked = false;
  return { x: clickX, y: clickY };
}

export function hasGestured() {
  return anyGesture;
}
