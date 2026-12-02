// SHADOW BREAKER — boot, the fixed-step loop, the screen state machine
// (menu / play / pause / over), collisions, scoring, the NOVA bomb and
// the damage rules. All rules live here; the modules only move and draw.
import { COMBAT, PALETTE, PLAYER, STEP, VIEW } from './config.js';
import { makeRng } from './rng.js';
import { bindInput, makeInput } from './input.js';
import { setSoundEnabled, soundEnabled, sfx } from './audio.js';
import { drawGameOver, drawMenu, drawPaused, drawWorld, spawnExplosion, stepParticles } from './render.js';
import { makePlayer, resetPlayer, stepPlayer } from './player.js';
import { stepEnemies } from './enemies.js';
import { stepBoss } from './boss.js';
import { makeWaveState, startWave, stepWaves } from './waves.js';
import { maybeDrop, spawnPowerup, stepOrbs, stepPowerups } from './powerups.js';
import { stageShot } from './shots.js';

export function makeGame(seed) {
  const rng = makeRng(seed >>> 0 || (Date.now() % 2147483647));
  const game = {
    rng,
    seed,
    screen: 'menu',
    time: 0,
    score: 0,
    best: 0,
    newBest: false,
    combo: 0,
    comboTimer: 0,
    kills: 0,
    wave: 0,
    lives: 3,
    credits: 3,
    energy: 0,
    shield: false,
    rapidTimer: 0,
    player: makePlayer(),
    bullets: [],
    enemyBullets: [],
    enemies: [],
    orbs: [],
    powerups: [],
    particles: [],
    floaters: [],
    boss: null,
    waveState: makeWaveState(),
    banner: null,
    muzzle: 0,
    hitFlash: 0,
    novaFlash: 0,
    shake: 0,
    input: makeInput(),
    starLayers: [
      { color: 'rgba(226,232,240,0.7)', speed: 22, stars: [] },
      { color: 'rgba(165,243,252,0.8)', speed: 46, stars: [] },
    ],
    menuDrift: [],
    shotMode: false,
  };
  for (const layer of game.starLayers) {
    for (let i = 0; i < 42; i += 1) {
      layer.stars.push({ x: Math.random() * VIEW.width, y: Math.random() * VIEW.height, size: Math.random() < 0.5 ? 1 : 2 });
    }
  }
  for (let i = 0; i < 7; i += 1) {
    game.menuDrift.push({
      x: 120 + i * 170 + Math.random() * 60,
      y: 130 + (i % 3) * 200 + Math.random() * 60,
      rot: Math.random() * 0.8 - 0.4,
      speed: 12 + Math.random() * 18,
    });
  }
  return game;
}

export function resetGame(game) {
  game.score = 0;
  game.combo = 0;
  game.comboTimer = 0;
  game.kills = 0;
  game.wave = 0;
  game.lives = 3;
  game.credits = 3;
  game.energy = 0;
  game.shield = false;
  game.rapidTimer = 0;
  game.newBest = false;
  game.bullets = [];
  game.enemyBullets = [];
  game.enemies = [];
  game.orbs = [];
  game.powerups = [];
  game.particles = [];
  game.floaters = [];
  game.boss = null;
  game.waveState = makeWaveState();
  game.banner = null;
  game.hitFlash = 0;
  game.novaFlash = 0;
  game.shake = 0;
  resetPlayer(game.player);
}

function startPlaying(game) {
  resetGame(game);
  game.screen = 'play';
  startWave(game, 1);
}

function damagePlayer(game, source) {
  const { player } = game;
  if (!player.alive || player.invuln > 0 || game.screen !== 'play') return;
  if (game.shield) {
    game.shield = false;
    player.invuln = 1.2;
    game.banner = { text: 'SHIELD DOWN', sub: 'The shield took the hit', t: 1.2 };
    spawnExplosion(game, player.x, player.y, PALETTE.cyan, 14);
    sfx.hit();
    return;
  }
  game.lives -= 1;
  game.combo = 0;
  game.comboTimer = 0;
  game.hitFlash = 1;
  game.shake = 14;
  spawnExplosion(game, player.x, player.y, PALETTE.red, 22);
  sfx.hit();
  game.banner = { text: source === 'bullet' ? 'HIT BY SHADOW FIRE!' : 'RAMMED BY A SHADOW!', sub: `${game.lives} ${game.lives === 1 ? 'life' : 'lives'} left`, t: 1.4 };
  if (game.lives <= 0) {
    player.alive = false;
    endGame(game);
  } else {
    player.invuln = PLAYER.invulnSeconds;
  }
}

function endGame(game) {
  game.screen = 'over';
  game.newBest = game.score > game.best;
  if (game.newBest) game.best = game.score;
  spawnExplosion(game, game.player.x, game.player.y, PALETTE.orange, 46);
  sfx.gameOver();
}

export function fireNova(game) {
  if (game.energy < 100 || game.screen !== 'play') return;
  game.energy = 0;
  game.novaFlash = 1;
  game.shake = 10;
  // Every hostile bullet turns into points; every shadow takes heavy damage.
  game.score += game.enemyBullets.length * 10;
  game.enemyBullets = [];
  for (const e of game.enemies) {
    e.hp -= COMBAT.novaDamage;
    e.flash = 0.15;
    if (e.hp <= 0) killEnemy(game, e, true);
  }
  if (game.boss) {
    game.boss.hp -= COMBAT.novaDamage;
    game.boss.flash = 0.2;
  }
  game.enemies = game.enemies.filter((e) => e.hp > 0);
  spawnExplosion(game, game.player.x, game.player.y, PALETTE.gold, 40);
  game.particles.push({
    kind: 'ring', x: game.player.x, y: game.player.y, vx: 0, vy: 0,
    life: 0.6, maxLife: 0.6, size: 20, color: PALETTE.gold,
  });
  sfx.nova();
}

function killEnemy(game, e, byNova = false) {
  game.kills += 1;
  game.combo = Math.min(COMBAT.comboMax, game.combo + 1);
  game.comboTimer = COMBAT.comboWindow;
  const gained = e.score + 25 * (game.combo - 1);
  game.score += gained;
  game.energy = Math.min(100, game.energy + COMBAT.energyPerKill);
  game.floaters.push({
    x: e.x, y: e.y - 10, text: `+${gained}`, color: '#fde68a',
    life: 0.9, maxLife: 0.9,
  });
  spawnExplosion(game, e.x, e.y, e.kind === 'tank' ? PALETTE.magenta : PALETTE.orange, e.kind === 'tank' ? 34 : 24);
  maybeDrop(game, e);
  sfx.enemyDie();
  if (e.kind === 'tank' || byNova) game.shake = Math.max(game.shake, 5);
}

function stepCollisions(game) {
  const { player } = game;
  // Player bullets vs enemies and boss.
  for (const b of game.bullets) {
    let hit = false;
    for (const e of game.enemies) {
      if (e.hp <= 0) continue;
      if (Math.hypot(b.x - e.x, b.y - e.y) < e.radius + b.radius) {
        e.hp -= b.damage;
        e.flash = 0.12;
        b.dead = true;
        hit = true;
        if (e.hp <= 0) killEnemy(game, e);
        break;
      }
    }
    if (!hit && game.boss) {
      const boss = game.boss;
      if (Math.hypot(b.x - boss.x, b.y - boss.y) < boss.radius + b.radius) {
        boss.hp -= b.damage;
        boss.flash = 0.1;
        b.dead = true;
        game.score += 5;
        if (boss.hp <= 0) {
          game.kills += 1;
          game.score += 2500;
          game.combo = Math.min(COMBAT.comboMax, game.combo + 1);
          game.comboTimer = COMBAT.comboWindow;
          game.floaters.push({ x: boss.x, y: boss.y - 60, text: '+2500', color: '#fde68a', life: 1.2, maxLife: 1.2 });
          spawnExplosion(game, boss.x, boss.y, PALETTE.magenta, 60);
          spawnExplosion(game, boss.x, boss.y, PALETTE.gold, 40);
          game.shake = 18;
          game.banner = { text: 'SHADOW LORD DOWN!', sub: '+2500 — the swarm scatters', t: 2.4 };
          for (let i = 0; i < 3; i += 1) spawnPowerup(game, boss.x + (i - 1) * 90, boss.y);
          sfx.bossDie();
          game.boss = null;
        }
      }
    }
  }
  game.bullets = game.bullets.filter((b) => !b.dead && b.x > -20 && b.x < VIEW.width + 20 && b.y > -20 && b.y < VIEW.height + 20);
  // Enemy bullets vs player.
  for (const b of game.enemyBullets) {
    if (player.alive && Math.hypot(b.x - player.x, b.y - player.y) < 15 + b.radius) {
      b.dead = true;
      damagePlayer(game, 'bullet');
    }
  }
  game.enemyBullets = game.enemyBullets.filter((b) => !b.dead && b.x > -30 && b.x < VIEW.width + 30 && b.y > -30 && b.y < VIEW.height + 30);
  // Enemies vs player (ramming).
  if (player.alive) {
    for (const e of game.enemies) {
      if (e.hp <= 0) continue;
      if (Math.hypot(e.x - player.x, e.y - player.y) < e.radius + 14) {
        e.hp = 0;
        killEnemy(game, e);
        damagePlayer(game, 'ram');
        break;
      }
    }
    game.enemies = game.enemies.filter((e) => e.hp > 0);
  }
  // Boss body vs player.
  if (game.boss && player.alive) {
    const boss = game.boss;
    if (Math.hypot(boss.x - player.x, boss.y - player.y) < boss.radius + 14) {
      damagePlayer(game, 'ram');
    }
  }
}

export function stepPlay(game, dt) {
  if (game.banner && game.banner.t > 0) game.banner.t -= dt;
  if (game.muzzle > 0) game.muzzle -= dt;
  if (game.hitFlash > 0) game.hitFlash -= dt * 1.8;
  if (game.novaFlash > 0) game.novaFlash -= dt * 2.2;
  if (game.shake > 0) game.shake = Math.max(0, game.shake - dt * 30);
  if (game.comboTimer > 0) {
    game.comboTimer -= dt;
    if (game.comboTimer <= 0) game.combo = 0;
  }
  if (game.rapidTimer > 0) game.rapidTimer -= dt;
  stepPlayer(game, dt);
  stepEnemies(game, dt);
  stepBoss(game, dt);
  stepWaves(game, dt);
  stepOrbs(game, dt);
  stepPowerups(game, dt);
  stepCollisions(game);
  // Bullets fly.
  for (const b of game.bullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
  }
  for (const b of game.enemyBullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
  }
  stepParticles(game, dt);
}

function consumeEdges(game) {
  const input = game.input;
  if (input.pressedMute) {
    input.pressedMute = false;
    setSoundEnabled(!soundEnabled());
    const btn = document.getElementById('soundBtn');
    if (btn) btn.textContent = soundEnabled() ? 'Sound: ON' : 'Sound: OFF';
  }
  if (input.pressedNova) {
    input.pressedNova = false;
    if (game.screen === 'play') fireNova(game);
  }
  if (input.pressedPause) {
    input.pressedPause = false;
    if (game.screen === 'play') game.screen = 'pause';
    else if (game.screen === 'pause') game.screen = 'play';
  }
  if (input.pressedStart) {
    input.pressedStart = false;
    if (game.screen === 'menu' || game.screen === 'over') startPlaying(game);
    else if (game.screen === 'pause') game.screen = 'play';
  }
  if (input.pressedRestart) {
    input.pressedRestart = false;
    if (game.screen === 'play' || game.screen === 'pause' || game.screen === 'over') startPlaying(game);
  }
}

export function boot() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(window.location.search);
  const seedParam = Number.parseInt(params.get('seed') || '', 10);
  const seed = Number.isFinite(seedParam) ? seedParam : (Date.now() % 2147483647);
  const game = makeGame(seed);
  const shot = params.get('shot');
  game.shotMode = Boolean(shot);

  const pauseBtn = document.getElementById('pauseBtn');
  const restartBtn = document.getElementById('restartBtn');
  const soundBtn = document.getElementById('soundBtn');
  if (pauseBtn) {
    pauseBtn.addEventListener('click', () => {
      if (game.screen === 'play') game.screen = 'pause';
      else if (game.screen === 'pause') game.screen = 'play';
    });
  }
  if (restartBtn) restartBtn.addEventListener('click', () => startPlaying(game));
  if (soundBtn) {
    soundBtn.textContent = 'Sound: ON';
    soundBtn.addEventListener('click', () => {
      setSoundEnabled(!soundEnabled());
      soundBtn.textContent = soundEnabled() ? 'Sound: ON' : 'Sound: OFF';
    });
  }
  bindInput(game.input, canvas, {
    onCanvasClick() {
      if (game.screen === 'menu' || game.screen === 'over') startPlaying(game);
    },
  });

  if (shot) {
    // Screenshot scene: play the real rules forward, freeze on the frame.
    const staged = stageShot(shot, game);
    game.screen = staged;
    drawFrame(ctx, game);
    window.__shotReady = true;
    document.title = `SHOT ${shot} READY`;
    console.log(`SHOT ${shot} score=${game.score} wave=${game.wave} kills=${game.kills} lives=${game.lives} enemies=${game.enemies.length} ebullets=${game.enemyBullets.length} orbs=${game.orbs.length} particles=${game.particles.length} boss=${game.boss ? `${game.boss.hp}/${game.boss.maxHp}` : 'none'} banner=${game.banner ? `${game.banner.text}@${game.banner.t.toFixed(2)}` : 'none'} enemyY=${game.enemies.map((e) => `${e.kind}:${Math.round(e.y)}`).join(',')}`);
    return game;
  }

  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    consumeEdges(game);
    game.time += dt;
    if (game.screen === 'play') {
      acc += dt;
      let guard = 0;
      while (acc >= STEP && guard < 5) {
        stepPlay(game, STEP);
        acc -= STEP;
        guard += 1;
      }
      if (guard === 5) acc = 0;
    } else if (game.screen === 'menu') {
      for (const d of game.menuDrift) {
        d.y += d.speed * dt;
        if (d.y > VIEW.height + 30) {
          d.y = -30;
          d.x = 60 + Math.random() * (VIEW.width - 120);
        }
      }
    }
    drawFrame(ctx, game);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return game;
}

function drawFrame(ctx, game) {
  ctx.save();
  if (game.shake > 0.5) {
    ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
  }
  if (game.screen === 'menu') drawMenu(ctx, game);
  else if (game.screen === 'pause') drawPaused(ctx, game);
  else if (game.screen === 'over') drawGameOver(ctx, game);
  else drawWorld(ctx, game);
  ctx.restore();
}
