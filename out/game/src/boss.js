// boss.js — the SHADOW LORD: a huge shadow creature every 5th wave.
// HP bar is drawn by render.js. Attacks: radial bullet rings, aimed fans,
// and summoning minions. Defeating it pays a big bonus.
import { W, H } from './render.js';
import { spawnExplosion, addFloatText } from './render.js';
import { sfx } from './audio.js';
import { spawnEnemy } from './enemies.js';

export function makeBoss(s) {
  const hp = 220 + s.wave * 40;
  return {
    x: W / 2, y: -90,
    r: 64,
    hp, maxHp: hp,
    t: 0,
    attackCd: 2.5,
    summonCd: 6,
    entering: true,
    score: 5000,
  };
}

export function updateBoss(s, dt) {
  const b = s.boss;
  if (!b) return;
  b.t += dt;
  if (b.entering) {
    b.y += 90 * dt;
    if (b.y >= 210) { b.entering = false; }
    return;
  }
  // Slow menacing drift across the top.
  b.x = W / 2 + Math.sin(b.t * 0.55) * (W / 2 - 160);
  b.y = 210 + Math.sin(b.t * 1.1) * 26;

  b.attackCd -= dt;
  if (b.attackCd <= 0) {
    b.attackCd = 2.4 - Math.min(0.9, s.wave * 0.04);
    const pattern = Math.floor(Math.random() * 3);
    if (pattern === 0) {
      // Radial ring.
      const n = 12 + Math.floor(s.wave / 5) * 2;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + b.t;
        s.bullets.push({ x: b.x, y: b.y, vx: Math.cos(a) * 220, vy: Math.sin(a) * 220, r: 6, friendly: false, life: 5 });
      }
    } else if (pattern === 1) {
      // Aimed 5-shot fan at the player.
      const base = Math.atan2(s.player.y - b.y, s.player.x - b.x);
      for (let i = -2; i <= 2; i++) {
        const a = base + i * 0.16;
        s.bullets.push({ x: b.x, y: b.y + 30, vx: Math.cos(a) * 330, vy: Math.sin(a) * 330, r: 6, friendly: false, life: 5 });
      }
    } else {
      // Spiral burst.
      for (let i = 0; i < 10; i++) {
        const a = b.t * 2 + (i / 10) * Math.PI * 2;
        s.bullets.push({ x: b.x, y: b.y, vx: Math.cos(a) * 190, vy: Math.sin(a) * 190, r: 6, friendly: false, life: 5 });
      }
    }
    sfx.enemyShoot();
  }

  b.summonCd -= dt;
  if (b.summonCd <= 0 && s.enemies.length < 6) {
    b.summonCd = 7;
    spawnEnemy(s, 'weaver', b.x - 90, b.y + 40);
    spawnEnemy(s, 'weaver', b.x + 90, b.y + 40);
  }
}

export function damageBoss(s, dmg) {
  const b = s.boss;
  if (!b) return;
  b.hp -= dmg;
  if (b.hp <= 0) killBoss(s);
}

export function killBoss(s) {
  const b = s.boss;
  if (!b) return;
  s.boss = null;
  s.kills++;
  s.score += b.score;
  s.bossKills++;
  addFloatText(s.texts, b.x, b.y, `+${b.score}  BOSS DOWN!`, '#ffd166');
  spawnExplosion(s.particles, b.x, b.y, true, '#bf00ff');
  spawnExplosion(s.particles, b.x, b.y, true, '#ff5e3a');
  s.shake = 14;
  sfx.explosion(true);
  // Boss drops a shower of energy orbs + a guaranteed power-up.
  for (let i = 0; i < 6; i++) {
    s.orbs.push({ x: b.x + (Math.random() - 0.5) * 160, y: b.y + (Math.random() - 0.5) * 80, vx: (Math.random() - 0.5) * 120, vy: 60 + Math.random() * 60, r: 9, life: 9 });
  }
  s.powerups.push({ x: b.x, y: b.y, vy: 70, r: 14, kind: Math.random() < 0.5 ? 'shield' : 'rapid', life: 10 });
}

export function drawBoss(ctx, s, t) {
  const b = s.boss;
  if (!b) return;
  ctx.save();
  ctx.translate(b.x, b.y);
  const pulse = 1 + Math.sin(t / 180) * 0.04;
  ctx.scale(pulse, pulse);
  ctx.shadowColor = '#bf00ff';
  ctx.shadowBlur = 34;
  ctx.fillStyle = '#12041f';
  ctx.strokeStyle = '#bf00ff';
  ctx.lineWidth = 3.5;

  // Crowned shadow skull with horns.
  ctx.beginPath();
  ctx.moveTo(-b.r * 0.4, -b.r * 1.15);
  ctx.quadraticCurveTo(-b.r * 0.9, -b.r * 0.7, -b.r * 0.62, -b.r * 0.25);
  ctx.quadraticCurveTo(-b.r * 1.05, -b.r * 0.1, -b.r * 0.95, b.r * 0.35);
  ctx.quadraticCurveTo(-b.r * 0.7, b.r * 0.85, -b.r * 0.35, b.r * 0.95);
  ctx.quadraticCurveTo(0, b.r * 1.1, b.r * 0.35, b.r * 0.95);
  ctx.quadraticCurveTo(b.r * 0.7, b.r * 0.85, b.r * 0.95, b.r * 0.35);
  ctx.quadraticCurveTo(b.r * 1.05, -b.r * 0.1, b.r * 0.62, -b.r * 0.25);
  ctx.quadraticCurveTo(b.r * 0.9, -b.r * 0.7, b.r * 0.4, -b.r * 1.15);
  ctx.quadraticCurveTo(b.r * 0.2, -b.r * 0.6, 0, -b.r * 0.62);
  ctx.quadraticCurveTo(-b.r * 0.2, -b.r * 0.6, -b.r * 0.4, -b.r * 1.15);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Burning eyes.
  ctx.shadowBlur = 18;
  ctx.shadowColor = '#ff2e63';
  ctx.fillStyle = '#ff2e63';
  const eyeY = -b.r * 0.1;
  ctx.beginPath();
  ctx.moveTo(-b.r * 0.42, eyeY - 8);
  ctx.lineTo(-b.r * 0.12, eyeY - 2);
  ctx.lineTo(-b.r * 0.42, eyeY + 12);
  ctx.closePath();
  ctx.moveTo(b.r * 0.42, eyeY - 8);
  ctx.lineTo(b.r * 0.12, eyeY - 2);
  ctx.lineTo(b.r * 0.42, eyeY + 12);
  ctx.closePath();
  ctx.fill();

  // Grinning maw.
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ff8fa8';
  ctx.beginPath();
  ctx.ellipse(0, b.r * 0.5, b.r * 0.34, b.r * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#12041f';
  for (let i = -2; i <= 2; i++) {
    ctx.fillRect(i * b.r * 0.12 - 2, b.r * 0.42, 4, b.r * 0.14);
  }
  ctx.restore();
}
