// SHADOW BREAKER — shadow enemies: five kinds, each with its own movement
// pattern, silhouette and threat, drawn as glowing neon shapes. Spawning
// and difficulty live in waves.js; this file only moves, shoots and draws.
import { PALETTE, POINTS, VIEW } from './config.js';
import { chance, range } from './rng.js';

export function makeEnemy(kind, x, y, rng, wave) {
  const speedScale = 1 + Math.min(0.9, (wave - 1) * 0.07);
  const base = {
    kind,
    x,
    y,
    t: range(rng, 0, Math.PI * 2),
    hp: 1,
    radius: 16,
    score: POINTS[kind] || 100,
    flash: 0,
    fireCd: range(rng, 1.2, 2.4),
    telegraph: 0,
    vx: 0,
    vy: 0,
  };
  if (kind === 'mite') {
    base.vy = range(rng, 95, 140) * speedScale;
    base.radius = 15;
    base.wobble = range(rng, 30, 70);
  } else if (kind === 'weaver') {
    base.vy = range(rng, 75, 110) * speedScale;
    base.radius = 17;
    base.wobble = range(rng, 90, 150);
    base.baseX = x;
  } else if (kind === 'chaser') {
    base.vy = range(rng, 70, 95) * speedScale;
    base.radius = 15;
    base.chase = range(rng, 70, 100) * speedScale;
  } else if (kind === 'shooter') {
    base.vy = range(rng, 30, 50) * speedScale;
    base.hoverY = range(rng, 110, 250);
    base.radius = 18;
    base.hp = 2;
  } else if (kind === 'tank') {
    base.vy = range(rng, 24, 38) * speedScale;
    base.radius = 30;
    base.hp = 4;
    base.fireCd = range(rng, 2.0, 3.0);
  }
  return base;
}

export function stepEnemies(game, dt) {
  const { player, rng } = game;
  for (const e of game.enemies) {
    e.t += dt;
    if (e.flash > 0) e.flash -= dt;
    if (e.kind === 'mite') {
      e.y += e.vy * dt;
      e.x += Math.sin(e.t * 2.2) * e.wobble * dt;
    } else if (e.kind === 'weaver') {
      e.y += e.vy * dt;
      e.x = e.baseX + Math.sin(e.t * 1.8) * e.wobble;
    } else if (e.kind === 'chaser') {
      e.y += e.vy * dt;
      if (player.alive) {
        const dx = player.x - e.x;
        const dy = player.y - e.y;
        const d = Math.hypot(dx, dy) || 1;
        e.x += (dx / d) * e.chase * dt;
        e.y += (dy / d) * e.chase * 0.6 * dt;
      }
    } else if (e.kind === 'shooter') {
      if (e.y < e.hoverY) e.y += e.vy * dt;
      else e.x += Math.sin(e.t * 1.1) * 42 * dt;
      e.fireCd -= dt;
      if (e.fireCd <= 0 && player.alive) {
        e.telegraph = 0.5;
        e.fireCd = range(rng, 2.2, 3.2);
      }
      if (e.telegraph > 0) {
        e.telegraph -= dt;
        if (e.telegraph <= 0) fireAimed(game, e);
      }
    } else if (e.kind === 'tank') {
      e.y += e.vy * dt;
      e.fireCd -= dt;
      if (e.fireCd <= 0 && e.y > 60 && e.y < 420) {
        e.fireCd = range(rng, 2.6, 3.6);
        fireRadial(game, e, 6, 170);
      }
    }
    e.x = Math.min(VIEW.width - 20, Math.max(20, e.x));
  }
  game.enemies = game.enemies.filter((e) => e.y < VIEW.height + 60 && e.hp > 0);
}

function fireAimed(game, e) {
  const { player } = game;
  const a = Math.atan2(player.y - e.y, player.x - e.x);
  for (let i = -1; i <= 1; i += 1) {
    const ang = a + i * 0.16;
    game.enemyBullets.push({
      x: e.x,
      y: e.y + 10,
      vx: Math.cos(ang) * 250,
      vy: Math.sin(ang) * 250,
      radius: 6,
    });
  }
}

export function fireRadial(game, e, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * Math.PI * 2 + e.t;
    game.enemyBullets.push({
      x: e.x,
      y: e.y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      radius: 6,
    });
  }
}

export function drawEnemy(ctx, e) {
  ctx.save();
  ctx.translate(e.x, e.y);
  const glow = e.telegraph > 0 ? '#ffffff' : null;
  if (e.kind === 'mite') {
    ctx.shadowColor = PALETTE.red;
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#3f0d1e';
    ctx.strokeStyle = PALETTE.red;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 17, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fecdd3';
    ctx.beginPath();
    ctx.arc(-5, -1, 2.2, 0, Math.PI * 2);
    ctx.arc(5, -1, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === 'weaver') {
    ctx.rotate(Math.PI / 4);
    ctx.shadowColor = PALETTE.violet;
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#1e1040';
    ctx.strokeStyle = PALETTE.violet;
    ctx.lineWidth = 2.5;
    ctx.fillRect(-12, -12, 24, 24);
    ctx.strokeRect(-12, -12, 24, 24);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#f5d0fe';
    ctx.beginPath();
    ctx.arc(-4, 0, 2.4, 0, Math.PI * 2);
    ctx.arc(4, 0, 2.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === 'chaser') {
    ctx.shadowColor = PALETTE.orange;
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#431407';
    ctx.strokeStyle = PALETTE.orange;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(13, 11);
    ctx.lineTo(0, 5);
    ctx.lineTo(-13, 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffedd5';
    ctx.beginPath();
    ctx.arc(0, -3, 2.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === 'shooter') {
    if (glow) {
      ctx.shadowColor = glow;
      ctx.shadowBlur = 26;
    } else {
      ctx.shadowColor = PALETTE.red;
      ctx.shadowBlur = 16;
    }
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#2a0a1e';
    ctx.strokeStyle = e.telegraph > 0 ? '#ffffff' : '#fb7185';
    ctx.lineWidth = 2.5;
    ctx.fillRect(-13, -13, 26, 26);
    ctx.strokeRect(-13, -13, 26, 26);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff1f2';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === 'tank') {
    ctx.shadowColor = PALETTE.magenta;
    ctx.shadowBlur = 20;
    ctx.fillStyle = '#2a0a2e';
    ctx.strokeStyle = PALETTE.magenta;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      const px = Math.cos(a) * 30;
      const py = Math.sin(a) * 30;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#f5d0fe';
    ctx.beginPath();
    ctx.arc(-8, -4, 3, 0, Math.PI * 2);
    ctx.arc(8, -4, 3, 0, Math.PI * 2);
    ctx.arc(0, 8, 3, 0, Math.PI * 2);
    ctx.fill();
    // HP pips: the tank's remaining health is always readable.
    ctx.fillStyle = PALETTE.magenta;
    for (let i = 0; i < e.hp; i += 1) ctx.fillRect(-14 + i * 8, -42, 6, 4);
  }
  // White flash on the frame a bullet lands.
  if (e.flash > 0) {
    ctx.globalAlpha = Math.min(1, e.flash * 8);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function spawnBurst(game, kind, count) {
  for (let i = 0; i < count; i += 1) {
    const x = range(game.rng, 60, VIEW.width - 60);
    game.enemies.push(makeEnemy(kind, x, range(game.rng, -80, -30), game.rng, game.wave));
  }
}
