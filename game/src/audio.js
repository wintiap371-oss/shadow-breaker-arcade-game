// audio.js — WebAudio synth sounds for SHADOW BREAKER. No audio files:
// every sound is synthesized with oscillators and filtered noise.
let ctx = null;
let muted = false;

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

export function unlockAudio() {
  ac();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function tone(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  const t = c.currentTime;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(c.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(dur, vol, filterFreq) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  const t = c.currentTime;
  const len = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource();
  src.buffer = buf;
  const filt = c.createBiquadFilter();
  filt.type = 'lowpass';
  filt.frequency.value = filterFreq;
  const g = c.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filt).connect(g).connect(c.destination);
  src.start(t);
}

export const sfx = {
  shoot() { tone(880, 0.07, 'square', 0.05, 440); },
  enemyShoot() { tone(220, 0.12, 'sawtooth', 0.04, 110); },
  explosion(big) {
    noise(big ? 0.5 : 0.28, big ? 0.35 : 0.2, big ? 900 : 1400);
    tone(big ? 90 : 140, big ? 0.4 : 0.22, 'sine', 0.3, 40);
  },
  hit() {
    noise(0.18, 0.25, 700);
    tone(160, 0.18, 'sawtooth', 0.18, 60);
  },
  powerup() { tone(523, 0.09, 'sine', 0.16); setTimeout(() => tone(659, 0.09, 'sine', 0.16), 80); setTimeout(() => tone(784, 0.14, 'sine', 0.18), 160); },
  energy() { tone(1200, 0.06, 'sine', 0.08, 1600); },
  waveClear() { [440, 554, 659, 880].forEach((f, i) => setTimeout(() => tone(f, 0.16, 'triangle', 0.16), i * 110)); },
  bossWarn() { tone(55, 0.9, 'sawtooth', 0.3, 110); tone(58, 0.9, 'sawtooth', 0.25, 116); },
  overdrive() { tone(330, 0.12, 'triangle', 0.16, 990); setTimeout(() => tone(990, 0.2, 'triangle', 0.14, 1320), 120); },
  gameOver() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.18), i * 220)); },
  click() { tone(660, 0.05, 'sine', 0.1); },
};
