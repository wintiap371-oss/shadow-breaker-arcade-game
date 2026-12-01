// waves.js — wave flow, difficulty ramp, score and energy rules.
// Wave N spawns more and faster enemies; every 5th wave is a boss wave.
import { W } from './render.js';
import { spawnEnemy } from './enemies.js';
import { makeBoss } from './boss.js';
import { sfx } from './audio.js';

export function startWave(s) {
  s.waveState = 'fighting';
  s.spawnQueue = [];
  s.spawnTimer = 0;
  if (s.wave % 5 === 0) {
    s.banner = `WAVE ${s.wave} — BOSS`;
    s.bannerSub = 'The SHADOW LORD approaches…';
    s.bannerT = 2.2;
    s.boss = makeBoss(s);
    sfx.bossWarn();
    // A few minions with the boss.
    for (let i = 0; i < 3; i++) s.spawnQueue.push('weaver');
  } else {
    s.banner = `WAVE ${s.wave}`;
    s.bannerSub = waveFlavor(s.wave);
    s.bannerT = 2.2;
    const count = 6 + s.wave * 2;
    for (let i = 0; i < count; i++) s.spawnQueue.push(pickType(s.wave));
  }
}

function waveFlavor(wave) {
  if (wave === 1) return 'Destroy the shadow swarm!';
  if (wave === 2) return 'They weave and dive…';
  if (wave === 3) return 'Shooters take aim — keep moving!';
  if (wave === 4) return 'Rushers incoming — fast and sharp!';
  return 'The swarm grows stronger…';
}

function pickType(wave) {
  const r = Math.random();
  if (wave === 1) return r < 0.6 ? 'weaver' : 'chaser';
  if (wave === 2) return r < 0.45 ? 'weaver' : r < 0.8 ? 'chaser' : 'shooter';
  if (wave === 3) return r < 0.35 ? 'weaver' : r < 0.6 ? 'chaser' : r < 0.85 ? 'shooter' : 'rusher';
  if (r < 0.3) return 'weaver';
  if (r < 0.55) return 'chaser';
  if (r < 0.8) return 'shooter';
  return 'rusher';
}

export function updateWaves(s, dt) {
  if (s.bannerT > 0) s.bannerT -= dt;
  if (s.waveState === 'fighting') {
    if (s.spawnQueue.length > 0) {
      s.spawnTimer -= dt;
      if (s.spawnTimer <= 0) {
        s.spawnTimer = Math.max(0.25, 0.9 - s.wave * 0.04);
        spawnEnemy(s, s.spawnQueue.shift());
      }
    } else if (s.enemies.length === 0 && !s.boss) {
      // Wave cleared.
      const bonus = 500 * s.wave;
      s.score += bonus;
      s.waveState = 'cleared';
      s.clearTimer = 2.4;
      s.banner = `WAVE ${s.wave} CLEAR!`;
      s.bannerSub = `Bonus +${bonus}`;
      s.bannerT = 2.4;
      sfx.waveClear();
    }
  } else if (s.waveState === 'cleared') {
    s.clearTimer -= dt;
    if (s.clearTimer <= 0) {
      s.wave++;
      startWave(s);
    }
  }
}

export function addEnergy(s, amount) {
  if (s.overdrive > 0) return;
  s.energy = Math.min(100, s.energy + amount);
  if (s.energy >= 100) {
    s.overdrive = 10;
    s.energy = 0;
    s.banner = 'OVERDRIVE!';
    s.bannerSub = 'Double fire for 10 seconds';
    s.bannerT = 1.6;
    sfx.overdrive();
  }
}
