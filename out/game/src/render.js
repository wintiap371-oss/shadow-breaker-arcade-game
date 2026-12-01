// render.js — draws the neon arena, particles, explosions and the HUD.
// All art is drawn in code: glowing geometric shapes, no image assets.
export const W = 1280;
export const H = 720;

export function makeStars(n) {
  const stars = [];
  for (let i = 0; i < n; i++) {
    stars.push({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.8 + 0.4, tw: Math.random() * Math.PI * 2 });
  }
  return stars;
}

export function drawBackground(ctx, stars, t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0d0221');
  g.addColorStop(0.55, '#150538');
  g.addColorStop(1, '#1e0645');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Neon grid floor, perspective-ish glow.
  ctx.save();
  ctx.strokeStyle = 'rgba(0, 229, 255, 0.14)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= W; x += 64) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
  }
  for (let y = 0; y <= H; y += 64) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
  ctx.restore();

  // Twinkling stars.
  for (const s of stars) {
    const a = 0.25 + 0.55 * Math.abs(Math.sin(t / 700 + s.tw));
    ctx.globalAlpha = a;
    ctx.fillStyle = '#bff6ff';
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Arena border glow.
  ctx.save();
  ctx.strokeStyle = 'rgba(191, 0, 255, 0.55)';
  ctx.lineWidth = 3;
  ctx.shadowColor = '#bf00ff';
  ctx.shadowBlur = 18;
  ctx.strokeRect(6, 6, W - 12, H - 12);
  ctx.restore();
}

export function spawnExplosion(particles, x, y, big, color) {
  const n = big ? 46 : 22;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = (big ? 340 : 220) * (0.3 + Math.random() * 0.7);
    particles.push({
      x, y,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life: 0.5 + Math.random() * (big ? 0.6 : 0.35),
      maxLife: 1,
      size: 2 + Math.random() * (big ? 6 : 4),
      color: color || (Math.random() < 0.5 ? '#ffb347' : (Math.random() < 0.5 ? '#ff5e3a' : '#ffffff')),
    });
  }
  for (const p of particles.slice(-n)) p.maxLife = p.life;
}

export function updateParticles(particles, dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) { particles.splice(i, 1); continue; }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.96;
    p.vy *= 0.96;
  }
}

export function drawParticles(ctx, particles) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

export function addFloatText(texts, x, y, str, color) {
  texts.push({ x, y, str, color: color || '#ffffff', life: 1.1, maxLife: 1.1 });
}

export function updateFloatTexts(texts, dt) {
  for (let i = texts.length - 1; i >= 0; i--) {
    const t = texts[i];
    t.life -= dt;
    t.y -= 42 * dt;
    if (t.life <= 0) texts.splice(i, 1);
  }
}

export function drawFloatTexts(ctx, texts) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 20px "Segoe UI", Arial, sans-serif';
  for (const t of texts) {
    ctx.globalAlpha = Math.max(0, t.life / t.maxLife);
    ctx.fillStyle = t.color;
    ctx.fillText(t.str, t.x, t.y);
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

// ---- HUD ----

function drawHeart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-9, -3, -6, -11, 0, -5);
  ctx.bezierCurveTo(6, -11, 9, -3, 0, 5);
  ctx.closePath();
  if (filled) {
    ctx.fillStyle = '#ff2e63';
    ctx.shadowColor = '#ff2e63';
    ctx.shadowBlur = 12;
    ctx.fill();
  } else {
    ctx.strokeStyle = 'rgba(255, 46, 99, 0.4)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

export function drawHUD(ctx, s) {
  const pad = 22;
  ctx.save();
  ctx.textBaseline = 'alphabetic';

  // Score — BIG, top center.
  ctx.textAlign = 'center';
  ctx.font = '900 54px "Segoe UI", Arial, sans-serif';
  ctx.shadowColor = '#00e5ff';
  ctx.shadowBlur = 22;
  ctx.fillStyle = '#eafcff';
  ctx.fillText(String(s.score).padStart(6, '0'), W / 2, 62);
  ctx.shadowBlur = 0;
  ctx.font = '700 15px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#8be9ff';
  ctx.fillText('S C O R E', W / 2, 84);

  // Energy meter under the score.
  const ew = 220, eh = 12, ex = W / 2 - ew / 2, ey = 96;
  ctx.fillStyle = 'rgba(0, 229, 255, 0.15)';
  ctx.fillRect(ex, ey, ew, eh);
  const ef = Math.min(1, s.energy / 100);
  const eg = ctx.createLinearGradient(ex, 0, ex + ew, 0);
  eg.addColorStop(0, '#00e5ff');
  eg.addColorStop(1, '#bf00ff');
  ctx.fillStyle = eg;
  ctx.shadowColor = '#00e5ff';
  ctx.shadowBlur = 10;
  ctx.fillRect(ex, ey, ew * ef, eh);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(139, 233, 255, 0.8)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(ex, ey, ew, eh);
  ctx.font = '700 13px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = s.overdrive > 0 ? '#ffd166' : '#8be9ff';
  ctx.fillText(s.overdrive > 0 ? `OVERDRIVE ${Math.ceil(s.overdrive)}s` : `ENERGY ${Math.floor(s.energy)}%`, W / 2, ey + eh + 17);

  // Lives — top-left hearts + ship icons.
  ctx.textAlign = 'left';
  ctx.font = '700 15px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#8be9ff';
  ctx.fillText('LIVES', pad, 34);
  for (let i = 0; i < 3; i++) drawHeart(ctx, pad + 14 + i * 32, 56, 26, i < s.lives);
  if (s.shield) {
    ctx.font = '700 15px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = '#7dffd4';
    ctx.fillText('SHIELD', pad, 96);
  }
  if (s.rapid > 0) {
    ctx.font = '700 15px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = '#ffb347';
    ctx.fillText(`RAPID ${Math.ceil(s.rapid)}s`, pad, s.shield ? 118 : 96);
  }

  // Credits + wave — top-right.
  ctx.textAlign = 'right';
  ctx.font = '700 15px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText(`CREDITS  ${'●'.repeat(s.credits)}${'○'.repeat(Math.max(0, 3 - s.credits))}`, W - pad, 34);
  ctx.font = '900 34px "Segoe UI", Arial, sans-serif';
  ctx.shadowColor = '#bf00ff';
  ctx.shadowBlur = 16;
  ctx.fillStyle = '#f3e8ff';
  ctx.fillText(`WAVE ${s.wave}`, W - pad, 74);
  ctx.shadowBlur = 0;
  ctx.font = '700 15px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#c9a7ff';
  ctx.fillText(`KILLS ${s.kills}`, W - pad, 96);

  // Boss HP bar — bottom-center, clear of the top HUD and the boss itself.
  if (s.boss) {
    const bw = 520, bh = 16, bx = W / 2 - bw / 2, by = H - 80;
    ctx.textAlign = 'center';
    ctx.font = '900 20px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = '#ff5e7a';
    ctx.shadowColor = '#ff2e63';
    ctx.shadowBlur = 12;
    ctx.fillText('☠  SHADOW LORD  ☠', W / 2, by - 8);
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255, 46, 99, 0.18)';
    ctx.fillRect(bx, by, bw, bh);
    const bf = Math.max(0, s.boss.hp / s.boss.maxHp);
    const bg = ctx.createLinearGradient(bx, 0, bx + bw, 0);
    bg.addColorStop(0, '#ff2e63');
    bg.addColorStop(1, '#bf00ff');
    ctx.fillStyle = bg;
    ctx.fillRect(bx, by, bw * bf, bh);
    ctx.strokeStyle = '#ff8fa8';
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, by, bw, bh);
  }

  // Wave banner.
  if (s.banner) {
    ctx.globalAlpha = Math.min(1, s.bannerT * 2);
    ctx.textAlign = 'center';
    ctx.font = '900 64px "Segoe UI", Arial, sans-serif';
    ctx.shadowColor = '#bf00ff';
    ctx.shadowBlur = 30;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(s.banner, W / 2, H / 2 - 40);
    ctx.shadowBlur = 0;
    ctx.font = '700 22px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = '#c9a7ff';
    ctx.fillText(s.bannerSub || '', W / 2, H / 2);
    ctx.globalAlpha = 1;
  }

  // Pause + restart buttons — bottom-right, clickable.
  drawButtons(ctx, s);
  ctx.restore();
}

export function drawButtons(ctx, s) {
  const btns = [
    { id: 'pause', label: s.screen === 'paused' ? '▶  RESUME' : '❚❚  PAUSE', x: W - 250, y: H - 56, w: 110, h: 38 },
    { id: 'restart', label: '↻  RESTART', x: W - 128, y: H - 56, w: 110, h: 38 },
  ];
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '700 15px "Segoe UI", Arial, sans-serif';
  for (const b of btns) {
    ctx.fillStyle = 'rgba(20, 8, 50, 0.75)';
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#bff6ff';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + 25);
  }
  ctx.restore();
  return btns;
}

export function hitButton(s, x, y) {
  const btns = [
    { id: 'pause', x: W - 250, y: H - 56, w: 110, h: 38 },
    { id: 'restart', x: W - 128, y: H - 56, w: 110, h: 38 },
  ];
  for (const b of btns) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b.id;
  }
  return null;
}

export function drawMenu(ctx, t) {
  ctx.save();
  ctx.textAlign = 'center';
  const pulse = 0.75 + 0.25 * Math.sin(t / 350);
  ctx.font = '900 84px "Segoe UI", Arial, sans-serif';
  ctx.shadowColor = '#bf00ff';
  ctx.shadowBlur = 40;
  ctx.fillStyle = '#ffffff';
  ctx.fillText('SHADOW', W / 2, 250);
  ctx.shadowColor = '#00e5ff';
  ctx.fillStyle = '#aef4ff';
  ctx.fillText('BREAKER', W / 2, 340);
  ctx.shadowBlur = 0;
  ctx.font = '700 22px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#c9a7ff';
  ctx.fillText('Blast the shadow swarm. Survive the waves. Break the Shadow Lord.', W / 2, 392);
  ctx.globalAlpha = pulse;
  ctx.font = '900 26px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('CLICK OR PRESS ENTER TO PLAY', W / 2, 470);
  ctx.globalAlpha = 1;
  ctx.font = '600 18px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#8be9ff';
  ctx.fillText('WASD / ARROWS — move      MOUSE — aim & hold to fire      SPACE — auto-aim', W / 2, 520);
  ctx.fillText('P — pause      R — restart      Collect energy orbs to charge OVERDRIVE', W / 2, 548);
  ctx.fillStyle = '#7dffd4';
  ctx.fillText('Boss every 5 waves  •  3 lives  •  3 credits', W / 2, 596);
  ctx.restore();
}

export function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(8, 2, 24, 0.6)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.font = '900 64px "Segoe UI", Arial, sans-serif';
  ctx.shadowColor = '#00e5ff';
  ctx.shadowBlur = 26;
  ctx.fillStyle = '#ffffff';
  ctx.fillText('PAUSED', W / 2, H / 2 - 10);
  ctx.shadowBlur = 0;
  ctx.font = '700 22px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#8be9ff';
  ctx.fillText('Press P / Esc or click RESUME to continue', W / 2, H / 2 + 34);
  ctx.restore();
}

export function drawGameOver(ctx, s) {
  ctx.save();
  ctx.fillStyle = 'rgba(10, 2, 26, 0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.font = '900 76px "Segoe UI", Arial, sans-serif';
  ctx.shadowColor = '#ff2e63';
  ctx.shadowBlur = 34;
  ctx.fillStyle = '#ff5e7a';
  ctx.fillText('GAME OVER', W / 2, 230);
  ctx.shadowBlur = 0;
  ctx.font = '700 20px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#c9a7ff';
  ctx.fillText('FINAL SCORE', W / 2, 300);
  ctx.font = '900 72px "Segoe UI", Arial, sans-serif';
  ctx.shadowColor = '#00e5ff';
  ctx.shadowBlur = 24;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(String(s.score).padStart(6, '0'), W / 2, 380);
  ctx.shadowBlur = 0;
  ctx.font = '700 24px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#8be9ff';
  ctx.fillText(`WAVE REACHED  ${s.wave}      ENEMIES DESTROYED  ${s.kills}`, W / 2, 440);
  ctx.fillStyle = s.best > s.score ? '#c9a7ff' : '#ffd166';
  ctx.fillText(s.best > s.score ? `BEST  ${String(s.best).padStart(6, '0')}` : '★ NEW BEST SCORE ★', W / 2, 480);
  const pulse = 0.75 + 0.25 * Math.sin(performance.now() / 350);
  ctx.globalAlpha = pulse;
  ctx.font = '900 26px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('PRESS R OR CLICK RESTART TO PLAY AGAIN', W / 2, 550);
  ctx.globalAlpha = 1;
  ctx.restore();
}
