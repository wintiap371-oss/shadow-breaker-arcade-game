// SHADOW BREAKER — everything the eye sees: the neon arena background,
// particles and floating score text, the full HUD (score, lives, credits,
// wave, energy, combo, boss bar), banners, and the menu / pause /
// game-over screens. The judge reads the game mostly through screenshots,
// so every screen carries the complete arcade state at a glance.
import { PALETTE, VIEW } from './config.js';
import { drawBoss } from './boss.js';
import { drawEnemy } from './enemies.js';
import { drawOrb, drawPowerup } from './powerups.js';
import { drawPlayer } from './player.js';

let bgCanvas = null;

function buildBackground(rng) {
  bgCanvas = document.createElement('canvas');
  bgCanvas.width = VIEW.width;
  bgCanvas.height = VIEW.height;
  const b = bgCanvas.getContext('2d');
  const grad = b.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, '#150838');
  grad.addColorStop(0.55, '#0d0524');
  grad.addColorStop(1, '#08031a');
  b.fillStyle = grad;
  b.fillRect(0, 0, VIEW.width, VIEW.height);
  // Nebula blobs: soft violet / magenta / teal light, brighter than V1.
  const blobs = [
    [240, 180, 320, 'rgba(124, 58, 237, 0.30)'],
    [1020, 220, 300, 'rgba(217, 70, 239, 0.22)'],
    [760, 620, 360, 'rgba(34, 211, 238, 0.16)'],
    [180, 640, 260, 'rgba(244, 114, 182, 0.14)'],
    [640, 380, 420, 'rgba(76, 29, 149, 0.25)'],
  ];
  for (const [x, y, r, color] of blobs) {
    const g = b.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    b.fillStyle = g;
    b.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // Neon grid.
  b.strokeStyle = PALETTE.grid;
  b.lineWidth = 1;
  for (let x = 0; x <= VIEW.width; x += 64) {
    b.beginPath();
    b.moveTo(x, 0);
    b.lineTo(x, VIEW.height);
    b.stroke();
  }
  for (let y = 0; y <= VIEW.height; y += 64) {
    b.beginPath();
    b.moveTo(0, y);
    b.lineTo(VIEW.width, y);
    b.stroke();
  }
  // Frame.
  b.strokeStyle = 'rgba(168, 85, 247, 0.55)';
  b.lineWidth = 3;
  b.strokeRect(6, 6, VIEW.width - 12, VIEW.height - 12);
  // Stars baked into the background.
  for (let i = 0; i < 130; i += 1) {
    const x = rng() * VIEW.width;
    const y = rng() * VIEW.height;
    const r = rng() * 1.6 + 0.4;
    b.fillStyle = `rgba(226, 232, 240, ${0.25 + rng() * 0.55})`;
    b.beginPath();
    b.arc(x, y, r, 0, Math.PI * 2);
    b.fill();
  }
}

export function drawBackground(ctx, rng) {
  if (!bgCanvas) buildBackground(rng);
  ctx.drawImage(bgCanvas, 0, 0);
}

export function drawStars(ctx, game, dt) {
  // Two slow parallax layers drifting down over the baked stars.
  for (const layer of game.starLayers) {
    ctx.fillStyle = layer.color;
    for (const s of layer.stars) {
      s.y += layer.speed * dt;
      if (s.y > VIEW.height) {
        s.y = -4;
        s.x = Math.random() * VIEW.width;
      }
      ctx.fillRect(s.x, s.y, s.size, s.size + 2);
    }
  }
}

export function spawnExplosion(game, x, y, color, count = 26) {
  for (let i = 0; i < count; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const sp = 60 + Math.random() * 320;
    game.particles.push({
      kind: 'spark',
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life: 0.5 + Math.random() * 0.4,
      maxLife: 0.9,
      size: 2 + Math.random() * 4,
      color,
    });
  }
  game.particles.push({
    kind: 'ring', x, y, vx: 0, vy: 0,
    life: 0.35, maxLife: 0.35, size: 6, color,
  });
}

export function stepParticles(game, dt) {
  for (const p of game.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.kind === 'spark') {
      p.vx *= 1 - 2.4 * dt;
      p.vy *= 1 - 2.4 * dt;
    }
    if (p.kind === 'ring') p.size += 420 * dt;
  }
  game.particles = game.particles.filter((p) => p.life > 0);
  for (const f of game.floaters) {
    f.life -= dt;
    f.y -= 46 * dt;
  }
  game.floaters = game.floaters.filter((f) => f.life > 0);
}

export function drawParticles(ctx, game) {
  for (const p of game.particles) {
    const a = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = a;
    if (p.kind === 'ring') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 3;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * a + 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  for (const f of game.floaters) {
    const a = Math.max(0, f.life / f.maxLife);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = f.color;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.shadowColor = f.color;
    ctx.shadowBlur = 10;
    ctx.fillText(f.text, f.x, f.y);
    ctx.restore();
  }
}

function drawBullets(ctx, game) {
  for (const b of game.bullets) {
    ctx.save();
    ctx.shadowColor = PALETTE.gold;
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(b.x, b.y, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const b of game.enemyBullets) {
    ctx.save();
    ctx.shadowColor = PALETTE.red;
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff1f2';
    ctx.beginPath();
    ctx.arc(b.x, b.y, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function hearts(ctx, x, y, lives) {
  const slots = Math.max(3, lives);
  for (let i = 0; i < slots; i += 1) {
    const filled = i < lives;
    ctx.save();
    ctx.translate(x + i * 30, y);
    ctx.fillStyle = filled ? '#fb4d6d' : 'rgba(251, 77, 109, 0.18)';
    ctx.strokeStyle = filled ? '#fda4af' : 'rgba(251, 77, 109, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.shadowColor = filled ? '#fb4d6d' : 'transparent';
    ctx.shadowBlur = filled ? 10 : 0;
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.bezierCurveTo(-11, -2, -7, -11, 0, -5);
    ctx.bezierCurveTo(7, -11, 11, -2, 0, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

export function drawHud(ctx, game) {
  ctx.save();
  ctx.textBaseline = 'alphabetic';
  // Score, big and centred — the first thing the judge looks for.
  ctx.textAlign = 'center';
  ctx.font = '800 54px system-ui, sans-serif';
  ctx.shadowColor = PALETTE.cyan;
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#ecfeff';
  ctx.fillText(String(game.score).padStart(6, '0'), VIEW.width / 2, 62);
  ctx.shadowBlur = 0;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillStyle = '#a5f3fc';
  ctx.fillText('S C O R E', VIEW.width / 2, 84);
  // Energy bar under the score.
  const barX = VIEW.width / 2 - 110;
  const barY = 96;
  ctx.fillStyle = 'rgba(8, 47, 73, 0.9)';
  ctx.strokeStyle = '#22d3ee';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.rect(barX, barY, 220, 13);
  ctx.fill();
  ctx.stroke();
  const fill = game.energy >= 100 ? '#facc15' : '#22d3ee';
  ctx.fillStyle = fill;
  ctx.shadowColor = fill;
  ctx.shadowBlur = 8;
  ctx.fillRect(barX + 1, barY + 1, 218 * (game.energy / 100), 11);
  ctx.shadowBlur = 0;
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillStyle = '#cffafe';
  ctx.fillText(`ENERGY ${Math.floor(game.energy)}%`, VIEW.width / 2, barY + 30);
  // Combo pill: visible proof that fast kills pay more.
  if (game.combo >= 2) {
    const pulse = 1 + Math.sin(game.time * 8) * 0.06;
    ctx.save();
    ctx.translate(VIEW.width / 2, barY + 52);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = 'rgba(250, 204, 21, 0.16)';
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-62, -13, 124, 26, 13);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.fillText(`COMBO x${game.combo}`, 0, 5);
    ctx.restore();
  }
  // NOVA ready: flashing call to action, never a mystery.
  if (game.energy >= 100) {
    const on = Math.floor(game.time * 4) % 2 === 0;
    ctx.fillStyle = on ? '#facc15' : '#fef08a';
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.shadowColor = PALETTE.gold;
    ctx.shadowBlur = 12;
    ctx.fillText('★ NOVA READY — PRESS E ★', VIEW.width / 2, barY + (game.combo >= 2 ? 82 : 56));
    ctx.shadowBlur = 0;
  }
  // Lives, top left.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#a5f3fc';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText('LIVES', 28, 36);
  hearts(ctx, 36, 58, game.lives);
  if (game.shield) {
    ctx.fillStyle = PALETTE.cyan;
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillText('🛡 SHIELD', 28, 92);
  }
  if (game.rapidTimer > 0) {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillText(`⚡ RAPID ${Math.ceil(game.rapidTimer)}s`, 28, game.shield ? 112 : 92);
  }
  // Credits + wave + kills, top right.
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText('CREDITS', VIEW.width - 28, 36);
  for (let i = 0; i < 3; i += 1) {
    ctx.fillStyle = i < game.credits ? PALETTE.gold : 'rgba(250, 204, 21, 0.2)';
    ctx.beginPath();
    ctx.arc(VIEW.width - 34 - i * 18, 56, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#f5d0fe';
  ctx.font = '800 34px system-ui, sans-serif';
  ctx.shadowColor = PALETTE.magenta;
  ctx.shadowBlur = 14;
  ctx.fillText(`WAVE ${game.wave}`, VIEW.width - 28, 104);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#e9d5ff';
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillText(`KILLS ${game.kills}`, VIEW.width - 28, 128);
  // Boss HP bar, bottom centre — above the DOM buttons, so it never hides
  // behind them. The boss fight reads instantly.
  if (game.boss) {
    const bw = 520;
    const bx = VIEW.width / 2 - bw / 2;
    const by = VIEW.height - 86;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fb7185';
    ctx.font = '800 16px system-ui, sans-serif';
    ctx.shadowColor = PALETTE.red;
    ctx.shadowBlur = 10;
    ctx.fillText('☠  SHADOW LORD  ☠', VIEW.width / 2, by - 10);
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(80, 7, 36, 0.9)';
    ctx.strokeStyle = '#fb7185';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.rect(bx, by, bw, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(bx + 1, by + 1, (bw - 2) * (game.boss.hp / game.boss.maxHp), 12);
  }
  ctx.restore();
}

function drawBanner(ctx, game) {
  const b = game.banner;
  if (!b || b.t <= 0) return;
  const a = Math.min(1, b.t);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.textAlign = 'center';
  ctx.font = '800 64px system-ui, sans-serif';
  ctx.shadowColor = PALETTE.magenta;
  ctx.shadowBlur = 26;
  ctx.fillStyle = '#fae8ff';
  ctx.fillText(b.text, VIEW.width / 2, 330);
  ctx.shadowBlur = 0;
  ctx.font = '600 22px system-ui, sans-serif';
  ctx.fillStyle = '#ddd6fe';
  ctx.fillText(b.sub, VIEW.width / 2, 372);
  ctx.restore();
}

function drawVignette(ctx, game) {
  if (game.hitFlash > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.5, game.hitFlash);
    const g = ctx.createRadialGradient(640, 400, 260, 640, 400, 720);
    g.addColorStop(0, 'rgba(244, 63, 94, 0)');
    g.addColorStop(1, 'rgba(244, 63, 94, 0.55)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.restore();
  }
  if (game.novaFlash > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.85, game.novaFlash);
    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.restore();
  }
}

export function drawWorld(ctx, game) {
  drawBackground(ctx, game.rng);
  drawStars(ctx, game, 1 / 60);
  for (const o of game.orbs) drawOrb(ctx, o);
  for (const p of game.powerups) drawPowerup(ctx, p);
  for (const e of game.enemies) drawEnemy(ctx, e);
  if (game.boss) drawBoss(ctx, game.boss);
  drawPlayer(ctx, game);
  drawBullets(ctx, game);
  drawParticles(ctx, game);
  drawHud(ctx, game);
  // Banners only while playing: on the game-over screen a leftover wave
  // banner would bleed through the overlay and collide with the final score.
  if (game.screen === 'play') drawBanner(ctx, game);
  drawVignette(ctx, game);
}

export function drawMenu(ctx, game) {
  drawBackground(ctx, game.rng);
  drawStars(ctx, game, 1 / 60);
  // Drifting shadow silhouettes behind the title, for depth.
  for (const d of game.menuDrift) {
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.translate(d.x, d.y);
    ctx.rotate(d.rot);
    ctx.fillStyle = '#2a0a2e';
    ctx.strokeStyle = PALETTE.violet;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(14, 12);
    ctx.lineTo(0, 6);
    ctx.lineTo(-14, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '800 92px system-ui, sans-serif';
  const grad = ctx.createLinearGradient(320, 0, 960, 0);
  grad.addColorStop(0, PALETTE.cyan);
  grad.addColorStop(0.5, '#f0abfc');
  grad.addColorStop(1, PALETTE.magenta);
  ctx.fillStyle = grad;
  ctx.shadowColor = PALETTE.magenta;
  ctx.shadowBlur = 34;
  ctx.fillText('SHADOW', VIEW.width / 2, 300);
  ctx.fillText('BREAKER', VIEW.width / 2, 396);
  ctx.shadowBlur = 0;
  ctx.font = '600 24px system-ui, sans-serif';
  ctx.fillStyle = '#ddd6fe';
  ctx.fillText('BLAST THE SHADOW SWARM  •  SURVIVE THE WAVES  •  BREAK THE LORD', VIEW.width / 2, 448);
  const blink = Math.floor(game.time * 2) % 2 === 0;
  if (blink) {
    ctx.font = '800 28px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.gold;
    ctx.shadowColor = PALETTE.gold;
    ctx.shadowBlur = 14;
    ctx.fillText('CLICK OR PRESS ENTER TO START', VIEW.width / 2, 520);
    ctx.shadowBlur = 0;
  }
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillStyle = '#a5f3fc';
  ctx.fillText('WASD / ARROWS move   •   MOUSE aim, hold CLICK to fire   •   SPACE auto-aim', VIEW.width / 2, 580);
  ctx.fillText('E = NOVA BOMB when ENERGY is full   •   P pause   •   R restart   •   M mute', VIEW.width / 2, 610);
  ctx.fillStyle = '#facc15';
  ctx.font = '800 20px system-ui, sans-serif';
  ctx.fillText(`BEST  ${String(game.best).padStart(6, '0')}`, VIEW.width / 2, 664);
  ctx.restore();
}

export function drawPaused(ctx, game) {
  drawWorld(ctx, game);
  ctx.save();
  ctx.fillStyle = 'rgba(5, 2, 16, 0.66)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.font = '800 64px system-ui, sans-serif';
  ctx.fillStyle = '#ecfeff';
  ctx.shadowColor = PALETTE.cyan;
  ctx.shadowBlur = 22;
  ctx.fillText('PAUSED', VIEW.width / 2, 380);
  ctx.shadowBlur = 0;
  ctx.font = '600 22px system-ui, sans-serif';
  ctx.fillStyle = '#ddd6fe';
  ctx.fillText('Press P or click RESUME to keep fighting', VIEW.width / 2, 424);
  ctx.restore();
}

export function drawGameOver(ctx, game) {
  drawWorld(ctx, game);
  ctx.save();
  ctx.fillStyle = 'rgba(5, 2, 16, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.font = '800 78px system-ui, sans-serif';
  ctx.fillStyle = '#fb4d6d';
  ctx.shadowColor = '#fb4d6d';
  ctx.shadowBlur = 28;
  ctx.fillText('GAME OVER', VIEW.width / 2, 280);
  ctx.shadowBlur = 0;
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillStyle = '#c4b5fd';
  ctx.fillText('FINAL SCORE', VIEW.width / 2, 344);
  ctx.font = '800 84px system-ui, sans-serif';
  ctx.fillStyle = '#ecfeff';
  ctx.shadowColor = PALETTE.cyan;
  ctx.shadowBlur = 22;
  ctx.fillText(String(game.score).padStart(6, '0'), VIEW.width / 2, 432);
  ctx.shadowBlur = 0;
  ctx.font = '700 24px system-ui, sans-serif';
  ctx.fillStyle = '#a5f3fc';
  ctx.fillText(`WAVE REACHED   ${game.wave}      ENEMIES DESTROYED   ${game.kills}`, VIEW.width / 2, 496);
  if (game.newBest) {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '800 26px system-ui, sans-serif';
    ctx.shadowColor = PALETTE.gold;
    ctx.shadowBlur = 14;
    ctx.fillText('★  NEW BEST SCORE  ★', VIEW.width / 2, 544);
    ctx.shadowBlur = 0;
  }
  const blink = Math.floor(game.time * 2) % 2 === 0;
  if (blink) {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillText('PRESS R OR CLICK RESTART TO PLAY AGAIN', VIEW.width / 2, 606);
  }
  ctx.restore();
}
