// player.js — the energy fighter: movement, aiming, firing, drawing.
import { W, H } from './render.js';
import { sfx } from './audio.js';

export function makePlayer() {
  return {
    x: W / 2, y: H - 120,
    vx: 0, vy: 0,
    r: 16,
    angle: -Math.PI / 2,
    fireCd: 0,
    invuln: 0,
    thrust: 0,
  };
}

export function updatePlayer(s, dt) {
  const p = s.player;
  const speed = 420;
  let ax = 0, ay = 0;
  if (s.keys['arrowleft'] || s.keys['a']) ax -= 1;
  if (s.keys['arrowright'] || s.keys['d']) ax += 1;
  if (s.keys['arrowup'] || s.keys['w']) ay -= 1;
  if (s.keys['arrowdown'] || s.keys['s']) ay += 1;
  if (ax !== 0 || ay !== 0) {
    const n = Math.hypot(ax, ay);
    ax /= n; ay /= n;
    p.thrust = 1;
  } else {
    p.thrust = 0;
  }
  p.vx += ax * speed * 6 * dt;
  p.vy += ay * speed * 6 * dt;
  p.vx *= Math.pow(0.0015, dt);
  p.vy *= Math.pow(0.0015, dt);
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.x = Math.max(24, Math.min(W - 24, p.x));
  p.y = Math.max(24, Math.min(H - 24, p.y));

  // Aim: mouse position, or auto-aim at the nearest enemy with Space.
  if (s.keys[' ']) {
    const target = nearestEnemy(s);
    if (target) p.angle = Math.atan2(target.y - p.y, target.x - p.x);
  } else if (s.mouse.x !== null) {
    p.angle = Math.atan2(s.mouse.y - p.y, s.mouse.x - p.x);
  }

  if (p.invuln > 0) p.invuln -= dt;
  if (p.fireCd > 0) p.fireCd -= dt;

  const firing = s.mouse.down || s.keys[' '];
  if (firing && p.fireCd <= 0) {
    firePlayer(s);
    p.fireCd = s.rapid > 0 ? 0.09 : 0.16;
  }
}

function nearestEnemy(s) {
  let best = null;
  let bestD = Infinity;
  const consider = (e) => {
    const d = (e.x - s.player.x) ** 2 + (e.y - s.player.y) ** 2;
    if (d < bestD) { bestD = d; best = e; }
  };
  for (const e of s.enemies) consider(e);
  if (s.boss) consider(s.boss);
  return best;
}

function firePlayer(s) {
  const p = s.player;
  const shots = s.overdrive > 0 ? 2 : 1;
  for (let i = 0; i < shots; i++) {
    const spread = shots === 2 ? (i === 0 ? -0.09 : 0.09) : 0;
    const a = p.angle + spread;
    s.bullets.push({
      x: p.x + Math.cos(a) * 22,
      y: p.y + Math.sin(a) * 22,
      vx: Math.cos(a) * 780,
      vy: Math.sin(a) * 780,
      r: 5,
      friendly: true,
      life: 1.2,
    });
  }
  sfx.shoot();
}

export function drawPlayer(ctx, s, t) {
  const p = s.player;
  if (p.invuln > 0 && Math.floor(t / 90) % 2 === 0) return; // blink while invulnerable
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle + Math.PI / 2);

  // Engine flame.
  if (p.thrust > 0) {
    const fl = 14 + Math.random() * 10;
    ctx.fillStyle = '#ffb347';
    ctx.shadowColor = '#ff7a00';
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.moveTo(-6, 16);
    ctx.lineTo(0, 16 + fl);
    ctx.lineTo(6, 16);
    ctx.closePath();
    ctx.fill();
  }

  // Hull — sleek energy fighter, cyan/white glow.
  ctx.shadowColor = '#00e5ff';
  ctx.shadowBlur = 18;
  const hull = ctx.createLinearGradient(0, -22, 0, 18);
  hull.addColorStop(0, '#ffffff');
  hull.addColorStop(0.5, '#7df3ff');
  hull.addColorStop(1, '#0090b3');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(0, -22);
  ctx.lineTo(6, -6);
  ctx.lineTo(18, 10);
  ctx.lineTo(8, 14);
  ctx.lineTo(4, 18);
  ctx.lineTo(-4, 18);
  ctx.lineTo(-8, 14);
  ctx.lineTo(-18, 10);
  ctx.lineTo(-6, -6);
  ctx.closePath();
  ctx.fill();

  // Cockpit.
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#eafcff';
  ctx.beginPath();
  ctx.arc(0, -6, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Shield ring.
  if (s.shield) {
    ctx.save();
    ctx.strokeStyle = 'rgba(125, 255, 212, 0.9)';
    ctx.lineWidth = 3;
    ctx.shadowColor = '#7dffd4';
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 30 + Math.sin(t / 200) * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

export function drawBullets(ctx, s) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const b of s.bullets) {
    ctx.fillStyle = b.friendly ? '#ffe066' : '#ff5e7a';
    ctx.shadowColor = b.friendly ? '#ffd166' : '#ff2e63';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
