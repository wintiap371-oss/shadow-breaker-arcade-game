// enemies.js — shadow creatures: movement patterns, attacks, collisions.
// Types: chaser (slowly hunts the player), weaver (sine drift), shooter
// (holds position and fires), rusher (fast straight dive).
import { W, H } from './render.js';
import { spawnExplosion, addFloatText } from './render.js';
import { sfx } from './audio.js';

export const ENEMY_TYPES = {
  chaser:  { hp: 2, score: 150, r: 18, speed: 110, color: '#b366ff' },
  weaver:  { hp: 1, score: 100, r: 15, speed: 150, color: '#ff5e7a' },
  shooter: { hp: 3, score: 200, r: 19, speed: 60,  color: '#ff2e63' },
  rusher:  { hp: 1, score: 120, r: 14, speed: 260, color: '#ff9f1c' },
};

export function spawnEnemy(s, type, x, y) {
  const def = ENEMY_TYPES[type];
  const e = {
    type,
    x: x !== undefined ? x : 40 + Math.random() * (W - 80),
    y: y !== undefined ? y : -30,
    hp: def.hp,
    maxHp: def.hp,
    r: def.r,
    speed: def.speed * (1 + (s.wave - 1) * 0.05),
    score: def.score,
    color: def.color,
    t: Math.random() * Math.PI * 2,
    shootCd: 1.5 + Math.random() * 2,
    vx: 0, vy: 0,
    phase: Math.random() * Math.PI * 2,
  };
  s.enemies.push(e);
  return e;
}

export function updateEnemies(s, dt) {
  const p = s.player;
  for (let i = s.enemies.length - 1; i >= 0; i--) {
    const e = s.enemies[i];
    e.t += dt;
    if (e.type === 'chaser') {
      const a = Math.atan2(p.y - e.y, p.x - e.x);
      e.vx = Math.cos(a) * e.speed;
      e.vy = Math.sin(a) * e.speed * 0.9;
    } else if (e.type === 'weaver') {
      e.vx = Math.sin(e.t * 2.4 + e.phase) * 190;
      e.vy = e.speed * 0.85;
    } else if (e.type === 'shooter') {
      e.vy = e.y < 130 ? e.speed : Math.sin(e.t * 1.2 + e.phase) * 40;
      e.vx = Math.cos(e.t * 0.9 + e.phase) * 60;
      e.shootCd -= dt;
      if (e.shootCd <= 0 && e.y > 0 && e.y < H * 0.6) {
        e.shootCd = 2.2 - Math.min(0.9, s.wave * 0.05);
        const a = Math.atan2(p.y - e.y, p.x - e.x);
        s.bullets.push({ x: e.x, y: e.y + e.r, vx: Math.cos(a) * 300, vy: Math.sin(a) * 300, r: 6, friendly: false, life: 4 });
        sfx.enemyShoot();
      }
    } else if (e.type === 'rusher') {
      e.vx = 0;
      e.vy = e.speed;
    }
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    if (e.x < 20) e.x = 20;
    if (e.x > W - 20) e.x = W - 20;
    // Weaver/rusher that drift off the bottom wrap back to the top.
    if (e.y > H + 40) {
      if (e.type === 'weaver' || e.type === 'rusher') { e.y = -30; e.x = 40 + Math.random() * (W - 80); }
      else s.enemies.splice(i, 1);
    }
    if (e.y < -60) s.enemies.splice(i, 1);
  }
}

export function damageEnemy(s, e, dmg) {
  e.hp -= dmg;
  if (e.hp <= 0) killEnemy(s, e);
}

export function killEnemy(s, e) {
  const idx = s.enemies.indexOf(e);
  if (idx >= 0) s.enemies.splice(idx, 1);
  s.kills++;
  s.score += e.score;
  addFloatText(s.texts, e.x, e.y, `+${e.score}`, '#ffd166');
  spawnExplosion(s.particles, e.x, e.y, false);
  sfx.explosion(false);
  // Drops: energy orb often, power-up sometimes.
  const roll = Math.random();
  if (roll < 0.45) {
    s.orbs.push({ x: e.x, y: e.y, vx: (Math.random() - 0.5) * 60, vy: 60, r: 9, life: 8 });
  } else if (roll < 0.45 + 0.14) {
    const kinds = ['shield', 'rapid', 'life'];
    const kind = Math.random() < 0.12 ? 'life' : kinds[Math.floor(Math.random() * 2)];
    s.powerups.push({ x: e.x, y: e.y, vy: 70, r: 14, kind, life: 9 });
  }
}

export function drawEnemies(ctx, s, t) {
  for (const e of s.enemies) {
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.shadowColor = e.color;
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#160a2e';
    ctx.strokeStyle = e.color;
    ctx.lineWidth = 2.5;

    if (e.type === 'chaser') {
      // Spiky shadow orb.
      ctx.rotate(e.t * 1.5);
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const rr = i % 2 === 0 ? e.r + 6 : e.r - 2;
        const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ff2e63';
      ctx.beginPath(); ctx.arc(-5, -2, 3, 0, Math.PI * 2); ctx.arc(5, -2, 3, 0, Math.PI * 2); ctx.fill();
    } else if (e.type === 'weaver') {
      // Shadow bat wings.
      const flap = Math.sin(e.t * 10) * 0.5;
      ctx.beginPath();
      ctx.moveTo(0, -e.r * 0.4);
      ctx.quadraticCurveTo(-e.r * 1.6, -e.r - flap * 10, -e.r * 1.8, e.r * 0.4);
      ctx.quadraticCurveTo(-e.r * 0.8, e.r * 0.6, 0, e.r * 0.7);
      ctx.quadraticCurveTo(e.r * 0.8, e.r * 0.6, e.r * 1.8, e.r * 0.4);
      ctx.quadraticCurveTo(e.r * 1.6, -e.r - flap * 10, 0, -e.r * 0.4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(-4, 0, 2.5, 0, Math.PI * 2); ctx.arc(4, 0, 2.5, 0, Math.PI * 2); ctx.fill();
    } else if (e.type === 'shooter') {
      // Shadow turret diamond.
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-e.r * 0.75, -e.r * 0.75, e.r * 1.5, e.r * 1.5);
      ctx.strokeRect(-e.r * 0.75, -e.r * 0.75, e.r * 1.5, e.r * 1.5);
      ctx.rotate(-Math.PI / 4);
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ff8fa8';
      ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(0, 0, 2.5, 0, Math.PI * 2); ctx.fill();
    } else {
      // Rusher: sharp dart.
      const a = Math.atan2(s.player.y - e.y, s.player.x - e.x);
      ctx.rotate(a + Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, -e.r - 6);
      ctx.lineTo(e.r * 0.7, e.r);
      ctx.lineTo(0, e.r * 0.4);
      ctx.lineTo(-e.r * 0.7, e.r);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(0, -2, 2.5, 0, Math.PI * 2); ctx.fill();
    }

    // HP pips for tough enemies.
    if (e.maxHp > 1 && e.hp < e.maxHp) {
      ctx.fillStyle = 'rgba(255, 46, 99, 0.85)';
      const w = e.r * 2;
      ctx.fillRect(-w / 2, -e.r - 10, w * (e.hp / e.maxHp), 3);
    }
    ctx.restore();
  }
}
