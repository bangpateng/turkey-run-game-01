// Gobble Dash — one job: every sound, synthesized with WebAudio. No audio files.
// Audio starts only after the player's first gesture (browser autoplay rule).

let ctx = null;
let muted = false;
let musicTimer = null;
let musicStep = 0;

// A short, cheerful farm loop: C major pentatonic, one note per beat.
const MUSIC_NOTES = [523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 440.0];
const MUSIC_BEAT = 0.22;

export function initAudio() {
  if (ctx) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    startMusic();
  } catch (_) {
    ctx = null;
  }
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type, vol, when = 0, slideTo = 0) {
  if (!ctx || muted) return;
  try {
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo > 0) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  } catch (_) { /* sound is decoration; never break the game */ }
}

function noiseBurst(dur, vol, filterFreq) {
  if (!ctx || muted) return;
  try {
    const t0 = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(t0);
  } catch (_) { /* decoration */ }
}

export function sfxJump() { tone(280, 0.16, 'sine', 0.22, 0, 620); }
export function sfxDoubleJump() { tone(420, 0.14, 'sine', 0.2, 0, 880); }
export function sfxPickup() { tone(880, 0.09, 'triangle', 0.2); tone(1318, 0.12, 'triangle', 0.18, 0.07); }
export function sfxFeather() { tone(659, 0.1, 'triangle', 0.2); tone(988, 0.14, 'triangle', 0.18, 0.08); }
export function sfxDash() { noiseBurst(0.22, 0.25, 1800); tone(300, 0.2, 'sawtooth', 0.1, 0, 900); }
export function sfxHit() { noiseBurst(0.18, 0.3, 500); tone(140, 0.25, 'square', 0.18, 0, 60); }
export function sfxCaught() { tone(392, 0.22, 'sawtooth', 0.2); tone(311, 0.22, 'sawtooth', 0.2, 0.2); tone(233, 0.4, 'sawtooth', 0.22, 0.4); }
export function sfxEscape() {
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.22, 'triangle', 0.22, i * 0.11));
}
export function sfxClick() { tone(700, 0.06, 'square', 0.12); }
export function sfxWarn() { tone(220, 0.12, 'square', 0.12); tone(220, 0.12, 'square', 0.12, 0.16); }

function startMusic() {
  if (musicTimer !== null || !ctx) return;
  musicTimer = window.setInterval(() => {
    if (muted || !ctx || ctx.state !== 'running') return;
    const f = MUSIC_NOTES[musicStep % MUSIC_NOTES.length];
    musicStep++;
    tone(f, MUSIC_BEAT * 0.9, 'triangle', 0.045);
  }, MUSIC_BEAT * 1000);
}
