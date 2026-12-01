// powerups.js — energy orbs and power-up drops: spawn, pickup, effects.
// Drops: shield (one free hit), rapid fire (8s), extra life (rare).
// Energy orbs feed the OVERDRIVE meter (see waves.js).
import { addFloatText } from './render.js';
import { addEnergy } from './waves.js';
import { sfx } from './audio.js';

export function updateOrbs(s, dt) {
  for (let i = s.orbs.length - 1; i >= 0; i--) {
    const o = s.orbs[i];
    o.life -= dt;
    o.x += o.vx * dt;
    o.y += o.vy * dt;
    o.vx *= 0.98;
    if (o.life <= 0 || o.y > 740) { s.orbs.splice(i, 1); continue; }
    const p = s.player;
    const d = Math.hypot(o.x - p.x, o.y - p.y);
    if (d < o.r + p.r + 6) {
      s.orbs.splice(i, 1);
      s.score += 25;
      addEnergy(s, 12);
      addFloatText(s.texts, o.x, o.y, '+25', '#7df3ff');
      sfx.energy();
    }
  }
}

export function updatePowerups(s, dt) {
  for (let i = s.powerups.length - 1; i >= 0; i--) {
    const u = s.powerups[i];
    u.life -= dt;
    u.y += u.vy * dt;
    if (u.life <= 0 || u.y > 740) { s.powerups.splice(i, 1); continue; }
    const p = s.player;
    const d = Math.hypot(u.x - p.x, u.y - p.y);
    if (d < u.r + p.r + 6) {
      s.powerups.splice(i, 1);
      applyPowerup(s, u.kind, u.x, u.y);
    }
  }
}

function applyPowerup(s, kind, x, y) {
  if (kind === 'shield') {
    s.shield = true;
    addFloatText(s.texts, x, y, 'SHIELD!', '#7dffd4');
  } else if (kind === 'rapid') {
    s.rapid = 8;
    addFloatText(s.texts, x, y, 'RAPID FIRE!', '#ffb347');
  } else if (kind === 'life') {
    if (s.lives < 3) {
      s.lives++;
      addFloatText(s.texts, x, y, '+1 LIFE!', '#ff5e7a');
    } else {
      s.score += 1000;
      addFloatText(s.texts, x, y, '+1000', '#ff5e7a');
    }
  }
  sfx.powerup();
}

export function drawOrbs(ctx, s, t) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const o of s.orbs) {
    const pulse = 1 + Math.sin(t / 150 + o.x) * 0.2;
    ctx.fillStyle = '#00e5ff';
    ctx.shadowColor = '#00e5ff';
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.r * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.r * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawPowerups(ctx, s, t) {
  for (const u of s.powerups) {
    ctx.save();
    ctx.translate(u.x, u.y);
    const bob = Math.sin(t / 200) * 3;
    ctx.translate(0, bob);
    ctx.shadowBlur = 16;
    if (u.kind === 'shield') {
      ctx.shadowColor = '#7dffd4';
      ctx.fillStyle = 'rgba(125, 255, 212, 0.25)';
      ctx.strokeStyle = '#7dffd4';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(0, 0, u.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#7dffd4';
      ctx.font = '900 18px "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('S', 0, 6);
    } else if (u.kind === 'rapid') {
      ctx.shadowColor = '#ffb347';
      ctx.fillStyle = 'rgba(255, 179, 71, 0.25)';
      ctx.strokeStyle = '#ffb347';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(0, 0, u.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.moveTo(2, -10); ctx.lineTo(-5, 1); ctx.lineTo(0, 1); ctx.lineTo(-2, 10); ctx.lineTo(6, -2); ctx.lineTo(1, -2);
      ctx.closePath(); ctx.fill();
    } else {
      ctx.shadowColor = '#ff5e7a';
      ctx.fillStyle = 'rgba(255, 94, 122, 0.25)';
      ctx.strokeStyle = '#ff5e7a';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(0, 0, u.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ff5e7a';
      ctx.beginPath();
      ctx.moveTo(0, 7);
      ctx.bezierCurveTo(-10, -2, -6, -10, 0, -4);
      ctx.bezierCurveTo(6, -10, 10, -2, 0, 7);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
}
