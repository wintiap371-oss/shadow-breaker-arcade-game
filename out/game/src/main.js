// main.js — SHADOW BREAKER: game loop, state machine, collisions, input,
// and the ?shot=1..4 staged scenes used for honest screenshots.
import { W, H, makeStars, drawBackground, drawParticles, updateParticles, spawnExplosion, addFloatText, updateFloatTexts, drawFloatTexts, drawHUD, drawMenu, drawPaused, drawGameOver, hitButton } from './render.js';
import { makePlayer, updatePlayer, drawPlayer, drawBullets } from './player.js';
import { updateEnemies, drawEnemies, damageEnemy, killEnemy, spawnEnemy } from './enemies.js';
import { updateBoss, drawBoss, damageBoss, makeBoss } from './boss.js';
import { startWave, updateWaves } from './waves.js';
import { updateOrbs, updatePowerups, drawOrbs, drawPowerups } from './powerups.js';
import { sfx, unlockAudio, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function freshState() {
  return {
    screen: 'menu',
    score: 0, lives: 3, credits: 3, wave: 1, kills: 0, bossKills: 0,
    best: 0,
    energy: 0, overdrive: 0, shield: false, rapid: 0,
    player: makePlayer(),
    enemies: [], boss: null,
    bullets: [], particles: [], texts: [], orbs: [], powerups: [],
    keys: {}, mouse: { x: null, y: null, down: false },
    stars: makeStars(90),
    banner: '', bannerSub: '', bannerT: 0,
    waveState: 'idle', spawnQueue: [], spawnTimer: 0, clearTimer: 0,
    shake: 0, flash: 0,
    frozen: false,
  };
}

let s = freshState();
try { s.best = Number(localStorage.getItem('shadow-breaker-best') || 0) || 0; } catch (e) { /* storage unavailable */ }

function resetGame() {
  const best = s.best;
  const stars = s.stars;
  s = freshState();
  s.best = best;
  s.stars = stars;
  s.screen = 'playing';
  startWave(s);
}

function hurtPlayer() {
  const p = s.player;
  if (p.invuln > 0 || s.screen !== 'playing') return;
  if (s.shield) {
    s.shield = false;
    p.invuln = 1.5;
    addFloatText(s.texts, p.x, p.y - 30, 'SHIELD DOWN!', '#7dffd4');
    sfx.hit();
    return;
  }
  s.lives--;
  s.shake = 12;
  s.flash = 0.35;
  spawnExplosion(s.particles, p.x, p.y, true, '#ff5e7a');
  sfx.hit();
  if (s.lives <= 0) {
    if (s.credits > 0) {
      s.credits--;
      s.lives = 3;
      p.invuln = 3;
      p.x = W / 2; p.y = H - 120;
      s.banner = 'CREDIT USED — CONTINUE!';
      s.bannerSub = `${s.credits} credit${s.credits === 1 ? '' : 's'} left`;
      s.bannerT = 2.2;
      sfx.waveClear();
    } else {
      gameOver();
    }
  } else {
    p.invuln = 2;
  }
}

function gameOver() {
  s.screen = 'gameover';
  if (s.score > s.best) {
    s.best = s.score;
    try { localStorage.setItem('shadow-breaker-best', String(s.best)); } catch (e) { /* storage unavailable */ }
  }
  sfx.gameOver();
}

function update(dt) {
  if (s.overdrive > 0) s.overdrive -= dt;
  if (s.rapid > 0) s.rapid -= dt;
  if (s.bannerT > 0) s.bannerT -= dt;
  if (s.shake > 0) s.shake = Math.max(0, s.shake - dt * 30);
  if (s.flash > 0) s.flash = Math.max(0, s.flash - dt);

  updatePlayer(s, dt);
  updateEnemies(s, dt);
  updateBoss(s, dt);
  updateWaves(s, dt);
  updateOrbs(s, dt);
  updatePowerups(s, dt);
  updateParticles(s.particles, dt);
  updateFloatTexts(s.texts, dt);

  // Bullets move.
  for (let i = s.bullets.length - 1; i >= 0; i--) {
    const b = s.bullets[i];
    b.life -= dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.life <= 0 || b.x < -20 || b.x > W + 20 || b.y < -20 || b.y > H + 20) s.bullets.splice(i, 1);
  }

  // Friendly bullets vs enemies / boss.
  for (let i = s.bullets.length - 1; i >= 0; i--) {
    const b = s.bullets[i];
    if (!b.friendly) continue;
    let hit = false;
    for (let j = s.enemies.length - 1; j >= 0; j--) {
      const e = s.enemies[j];
      if (Math.hypot(b.x - e.x, b.y - e.y) < b.r + e.r) {
        damageEnemy(s, e, 1);
        hit = true;
        break;
      }
    }
    if (!hit && s.boss && !s.boss.entering) {
      const bo = s.boss;
      if (Math.hypot(b.x - bo.x, b.y - bo.y) < b.r + bo.r) {
        damageBoss(s, 1);
        hit = true;
      }
    }
    if (hit) s.bullets.splice(i, 1);
  }

  // Enemy bullets vs player.
  for (let i = s.bullets.length - 1; i >= 0; i--) {
    const b = s.bullets[i];
    if (b.friendly) continue;
    if (Math.hypot(b.x - s.player.x, b.y - s.player.y) < b.r + s.player.r) {
      s.bullets.splice(i, 1);
      hurtPlayer();
    }
  }

  // Enemies touching the player.
  for (let j = s.enemies.length - 1; j >= 0; j--) {
    const e = s.enemies[j];
    if (Math.hypot(e.x - s.player.x, e.y - s.player.y) < e.r + s.player.r - 2) {
      killEnemy(s, e);
      hurtPlayer();
    }
  }
  if (s.boss && !s.boss.entering && Math.hypot(s.boss.x - s.player.x, s.boss.y - s.player.y) < s.boss.r + s.player.r - 6) {
    hurtPlayer();
  }
}

function render(t) {
  ctx.save();
  if (s.shake > 0) ctx.translate((Math.random() - 0.5) * s.shake, (Math.random() - 0.5) * s.shake);
  drawBackground(ctx, s.stars, t);
  if (s.screen !== 'menu') {
    drawOrbs(ctx, s, t);
    drawPowerups(ctx, s, t);
    drawEnemies(ctx, s, t);
    drawBoss(ctx, s, t);
    drawPlayer(ctx, s, t);
    drawBullets(ctx, s);
    drawParticles(ctx, s.particles);
    drawFloatTexts(ctx, s.texts);
    drawHUD(ctx, s);
  }
  ctx.restore();

  if (s.flash > 0) {
    ctx.fillStyle = `rgba(255, 46, 99, ${s.flash * 0.5})`;
    ctx.fillRect(0, 0, W, H);
  }
  if (s.screen === 'menu') drawMenu(ctx, t);
  else if (s.screen === 'paused') drawPaused(ctx);
  else if (s.screen === 'gameover') drawGameOver(ctx, s);
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  if (s.screen === 'playing') update(dt);
  render(now);
  requestAnimationFrame(loop);
}

// ---- input ----

function toGameCoords(ev) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (ev.clientX - r.left) * (W / r.width),
    y: (ev.clientY - r.top) * (H / r.height),
  };
}

const muteBtn = document.getElementById('mute-btn');
function setMuteLabel(muted) {
  if (muteBtn) muteBtn.textContent = muted ? 'Sound: OFF' : 'Sound: ON';
}

window.addEventListener('keydown', (ev) => {
  const k = ev.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) ev.preventDefault();
  s.keys[k] = true;
  unlockAudio();
  if (k === 'enter' && (s.screen === 'menu' || s.screen === 'gameover')) { sfx.click(); resetGame(); }
  if ((k === 'p' || k === 'escape') && (s.screen === 'playing' || s.screen === 'paused')) {
    s.screen = s.screen === 'playing' ? 'paused' : 'playing';
    sfx.click();
  }
  if (k === 'r' && s.screen !== 'menu') { sfx.click(); resetGame(); }
  if (k === 'm') setMuteLabel(toggleMute());
});

window.addEventListener('keyup', (ev) => { s.keys[ev.key.toLowerCase()] = false; });

canvas.addEventListener('mousemove', (ev) => {
  const p = toGameCoords(ev);
  s.mouse.x = p.x;
  s.mouse.y = p.y;
});
canvas.addEventListener('mousedown', (ev) => {
  unlockAudio();
  const p = toGameCoords(ev);
  s.mouse.x = p.x;
  s.mouse.y = p.y;
  const btn = hitButton(s, p.x, p.y);
  if (btn === 'pause' && (s.screen === 'playing' || s.screen === 'paused')) {
    s.screen = s.screen === 'playing' ? 'paused' : 'playing';
    sfx.click();
    return;
  }
  if (btn === 'restart' && s.screen !== 'menu') { sfx.click(); resetGame(); return; }
  if (s.screen === 'menu') { sfx.click(); resetGame(); return; }
  if (s.screen === 'gameover') { sfx.click(); resetGame(); return; }
  s.mouse.down = true;
});
window.addEventListener('mouseup', () => { s.mouse.down = false; });
canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());

if (muteBtn) {
  muteBtn.addEventListener('click', () => {
    unlockAudio();
    setMuteLabel(toggleMute());
  });
}

// ---- staged screenshot scenes (?shot=1..4) ----
// Real renders of the game with a staged state; the loop never runs, so
// the frame the screenshot takes is exactly the staged scene.

function stageShot(n) {
  s.frozen = true;
  s.screen = 'playing';
  s.player.x = W / 2;
  s.player.y = H - 130;
  s.player.angle = -Math.PI / 2;
  if (n === 1) {
    // Busy mid-play: score, lives, credits, wave all visible.
    s.score = 12850; s.wave = 3; s.lives = 3; s.credits = 3; s.energy = 65; s.kills = 41;
    s.banner = 'WAVE 3'; s.bannerSub = 'Shooters take aim — keep moving!'; s.bannerT = 99;
    const spots = [
      ['weaver', 300, 180], ['chaser', 520, 240], ['shooter', 760, 150],
      ['weaver', 950, 260], ['chaser', 180, 330], ['rusher', 640, 300],
      ['weaver', 860, 380], ['shooter', 420, 200], ['chaser', 1080, 200],
      ['rusher', 240, 420],
    ];
    for (const [type, x, y] of spots) spawnEnemy(s, type, x, y);
    s.bullets.push(
      { x: 640, y: 480, vx: 0, vy: -780, r: 5, friendly: true, life: 1 },
      { x: 620, y: 520, vx: -90, vy: -770, r: 5, friendly: true, life: 1 },
      { x: 660, y: 520, vx: 90, vy: -770, r: 5, friendly: true, life: 1 },
      { x: 760, y: 220, vx: -140, vy: 260, r: 6, friendly: false, life: 4 },
    );
    s.orbs.push({ x: 560, y: 420, vx: 0, vy: 0, r: 9, life: 9 }, { x: 720, y: 380, vx: 0, vy: 0, r: 9, life: 9 });
    spawnExplosion(s.particles, 520, 240, false);
  } else if (n === 2) {
    // Explosion + power-up moment.
    s.score = 24300; s.wave = 4; s.lives = 2; s.credits = 3; s.energy = 92; s.kills = 78;
    spawnEnemy(s, 'chaser', 300, 220);
    spawnEnemy(s, 'weaver', 900, 200);
    spawnEnemy(s, 'shooter', 760, 160);
    spawnEnemy(s, 'rusher', 480, 320);
    spawnExplosion(s.particles, 640, 300, true, '#ff5e3a');
    spawnExplosion(s.particles, 640, 300, true, '#ffb347');
    spawnExplosion(s.particles, 480, 320, false);
    s.powerups.push(
      { x: 560, y: 360, vy: 0, r: 14, kind: 'shield', life: 9 },
      { x: 720, y: 340, vy: 0, r: 14, kind: 'rapid', life: 9 },
      { x: 640, y: 430, vy: 0, r: 14, kind: 'life', life: 9 },
    );
    s.orbs.push({ x: 600, y: 400, vx: 0, vy: 0, r: 9, life: 9 }, { x: 690, y: 410, vx: 0, vy: 0, r: 9, life: 9 });
    addFloatText(s.texts, 640, 260, '+200', '#ffd166');
    s.bullets.push(
      { x: 640, y: 480, vx: 0, vy: -780, r: 5, friendly: true, life: 1 },
      { x: 620, y: 520, vx: -90, vy: -770, r: 5, friendly: true, life: 1 },
    );
  } else if (n === 3) {
    // Boss fight with HP bar visible.
    s.score = 31200; s.wave = 5; s.lives = 3; s.credits = 2; s.energy = 40; s.kills = 96;
    s.banner = 'WAVE 5 — BOSS'; s.bannerSub = 'The SHADOW LORD approaches…'; s.bannerT = 99;
    s.boss = makeBoss(s);
    s.boss.hp = Math.floor(s.boss.maxHp * 0.55);
    s.boss.entering = false;
    s.boss.y = 210;
    spawnEnemy(s, 'weaver', 420, 260);
    spawnEnemy(s, 'weaver', 860, 260);
    s.bullets.push(
      { x: 640, y: 480, vx: 0, vy: -780, r: 5, friendly: true, life: 1 },
      { x: 620, y: 520, vx: -60, vy: -770, r: 5, friendly: true, life: 1 },
      { x: 660, y: 520, vx: 60, vy: -770, r: 5, friendly: true, life: 1 },
      { x: 640, y: 280, vx: -120, vy: 200, r: 6, friendly: false, life: 5 },
      { x: 640, y: 280, vx: 120, vy: 200, r: 6, friendly: false, life: 5 },
      { x: 640, y: 280, vx: 0, vy: 240, r: 6, friendly: false, life: 5 },
    );
    s.orbs.push({ x: 560, y: 420, vx: 0, vy: 0, r: 9, life: 9 });
  } else if (n === 4) {
    // Game over with final score.
    s.score = 48750; s.wave = 7; s.kills = 132; s.lives = 0; s.credits = 0;
    s.best = 48750;
    s.screen = 'gameover';
  }
  // Pre-age particles so staged explosions read as a burst, not one dot:
  // in shot mode the loop never runs, so particles would otherwise all sit
  // on their spawn point.
  for (let i = 0; i < 20; i++) updateParticles(s.particles, 0.016);
  for (let i = 0; i < 8; i++) updateFloatTexts(s.texts, 0.016);
  render(performance.now());
}

// ---- boot ----
const params = new URLSearchParams(location.search);
const shot = Number(params.get('shot') || 0);
if (shot >= 1 && shot <= 4) {
  stageShot(shot);
} else {
  requestAnimationFrame(loop);
}
