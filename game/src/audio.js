// SHADOW BREAKER — all sound is WebAudio synth, no audio files. Every
// effect is a tiny oscillator/noise burst built at call time, so the game
// ships zero assets and loads nothing over the network.
let ctx = null;
let master = null;
let enabled = true;
let lastShootAt = 0;

export function setSoundEnabled(on) {
  enabled = on;
}

export function soundEnabled() {
  return enabled;
}

function audio() {
  if (!enabled) return null;
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.14;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freqFrom, freqTo, seconds, type, volume, when = 0) {
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), t0 + seconds);
  gain.gain.setValueAtTime(volume, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.02);
}

function noise(seconds, volume, lowpass) {
  const ac = audio();
  if (!ac) return;
  const len = Math.max(1, Math.floor(ac.sampleRate * seconds));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const gain = ac.createGain();
  gain.gain.value = volume;
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start();
}

export const sfx = {
  shoot() {
    const now = performance.now();
    if (now - lastShootAt < 45) return;
    lastShootAt = now;
    tone(880, 320, 0.07, 'square', 0.10);
  },
  enemyDie() {
    noise(0.22, 0.5, 2400);
    tone(220, 55, 0.22, 'sawtooth', 0.16);
  },
  orb() {
    tone(660, 1320, 0.10, 'sine', 0.16);
  },
  powerup() {
    tone(523, 523, 0.09, 'sine', 0.18);
    tone(659, 659, 0.09, 'sine', 0.18, 0.09);
    tone(784, 784, 0.14, 'sine', 0.18, 0.18);
  },
  hit() {
    noise(0.3, 0.6, 1200);
    tone(160, 40, 0.3, 'sawtooth', 0.25);
  },
  nova() {
    tone(180, 1800, 0.5, 'sawtooth', 0.2);
    noise(0.5, 0.5, 3200);
  },
  waveClear() {
    tone(523, 523, 0.1, 'triangle', 0.2);
    tone(659, 659, 0.1, 'triangle', 0.2, 0.1);
    tone(784, 784, 0.2, 'triangle', 0.22, 0.2);
  },
  bossWarn() {
    tone(98, 49, 0.7, 'sawtooth', 0.28);
    tone(147, 73, 0.7, 'sawtooth', 0.2, 0.15);
  },
  bossDie() {
    noise(0.8, 0.7, 1800);
    tone(220, 30, 0.8, 'sawtooth', 0.3);
  },
  gameOver() {
    tone(392, 392, 0.18, 'triangle', 0.2);
    tone(311, 311, 0.18, 'triangle', 0.2, 0.18);
    tone(233, 116, 0.5, 'triangle', 0.22, 0.36);
  },
};
