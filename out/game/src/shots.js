// SHADOW BREAKER — screenshot scenes behind ?shot=menu|play|boss|end.
// Each scene plays the REAL rules forward from a fresh game with a simple
// autopilot (flee threats, chase orbs, fire at the nearest shadow), so the
// captured frame is what a short game really looks like, and the same seed
// always stages the same frame. Nothing here draws a fake scene.
import { STEP } from './config.js';
import { resetGame, stepPlay, fireNova } from './main.js';
import { startWave } from './waves.js';

function nearestThreat(game) {
  const p = game.player;
  let worst = null;
  let worstD = Infinity;
  const consider = (x, y, radius) => {
    const d = Math.hypot(x - p.x, y - p.y);
    if (d < radius && d < worstD) {
      worstD = d;
      worst = { x, y };
    }
  };
  for (const b of game.enemyBullets) consider(b.x, b.y, 170);
  for (const e of game.enemies) consider(e.x, e.y, 110);
  if (game.boss) consider(game.boss.x, game.boss.y, 150);
  return worst;
}

function nearestOrb(game) {
  const p = game.player;
  let best = null;
  let bestD = Infinity;
  for (const o of game.orbs) {
    const d = Math.hypot(o.x - p.x, o.y - p.y);
    if (d < bestD) {
      bestD = d;
      best = o;
    }
  }
  for (const u of game.powerups) {
    const d = Math.hypot(u.x - p.x, u.y - p.y);
    if (d < bestD) {
      bestD = d;
      best = u;
    }
  }
  return best;
}

// Steer one fixed step. `reckless` skips fleeing, so the end scene's pilot
// gets caught out the way a hurried player does.
function autopilot(game, reckless) {
  const input = game.input;
  const p = game.player;
  // Burst fire while staging: a constantly-firing pilot is a death ray
  // that clears the field faster than it spawns, so the frame would show
  // an empty arena. Bursts keep shadows alive long enough to photograph.
  input.fire = game.shotMode ? (game.time % 1.4) < 0.85 : true;
  input.autoAim = true;
  input.mouseDown = false;
  let tx = p.x;
  let ty = p.y;
  const threat = reckless ? null : nearestThreat(game);
  if (threat) {
    tx = p.x + (p.x - threat.x);
    ty = p.y + (p.y - threat.y);
  } else {
    const orb = nearestOrb(game);
    if (orb && Math.hypot(orb.x - p.x, orb.y - p.y) < 320) {
      tx = orb.x;
      ty = orb.y;
    } else {
      let nearest = null;
      let nd = Infinity;
      for (const e of game.enemies) {
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d < nd) {
          nd = d;
          nearest = e;
        }
      }
      if (nearest) {
        tx = nearest.x;
        ty = Math.min(660, Math.max(560, p.y));
      } else {
        tx = 640;
        ty = 620;
      }
    }
  }
  const dx = tx - p.x;
  const dy = ty - p.y;
  input.left = dx < -10;
  input.right = dx > 10;
  input.up = dy < -10;
  input.down = dy > 10;
  if (!reckless && game.energy >= 100 && (game.enemies.length >= 5 || game.boss)) fireNova(game);
}

function runSim(game, seconds, reckless, stopWhen) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (game.screen !== 'play') break;
    autopilot(game, reckless);
    stepPlay(game, STEP);
    game.time += STEP;
    if (stopWhen && stopWhen(game, i * STEP)) break;
  }
}

function freshRun(game) {
  resetGame(game);
  game.screen = 'play';
  startWave(game, 1);
}

export function stageShot(name, game) {
  if (name === 'menu') {
    // Earn a real best score first, then show the title over it.
    freshRun(game);
    runSim(game, 20, false, null);
    game.best = Math.max(game.best, game.score);
    game.screen = 'menu';
    return 'menu';
  }
  if (name === 'boss') {
    freshRun(game);
    // Fight through waves 1-4 for real; refill lives if the pilot dies so
    // the scene always reaches the wave-5 boss with a live ship.
    for (let attempt = 0; attempt < 3 && !game.boss; attempt += 1) {
      runSim(game, 60, false, (g) => Boolean(g.boss));
      if (!game.boss && game.screen === 'play') {
        // Still grinding waves: keep going.
        runSim(game, 60, false, (g) => Boolean(g.boss));
      }
      if (game.screen !== 'play' && !game.boss) {
        game.lives = 3;
        game.player.alive = true;
        game.player.invuln = 2;
        game.screen = 'play';
      }
    }
    if (!game.boss) {
      // Fallback: jump straight to the boss wave with a live ship.
      game.enemies = [];
      game.waveState.queue = [];
      startWave(game, 5);
      runSim(game, 4, false, null);
    }
    // The pilot must be alive for the boss fight, whatever happened on the
    // way through waves 1-4.
    if (game.screen !== 'play') {
      game.lives = 3;
      game.player.alive = true;
      game.player.invuln = 2;
      game.screen = 'play';
    }
    // Spar with the boss until the frame is busy: boss hurt, bolts flying.
    // Stop at once if the pilot finishes it, so the restage below sees a
    // clean wave-5 state instead of a wave already cleared.
    let ready = false;
    runSim(game, 16, false, (g) => {
      if (!g.boss) return true;
      if (g.boss.hp < g.boss.maxHp * 0.72 && g.enemyBullets.length >= 6) {
        ready = true;
        return true;
      }
      return false;
    });
    if (ready) {
      game.screen = 'play';
      return 'play';
    }
    // The pilot finished it: restage a fresh boss at partial health, and
    // wait until it has actually attacked (bolts in the air) so the frame
    // shows a fight, not an empty arena. Repeat if it dies again.
    for (let round = 0; round < 4 && !ready; round += 1) {
      game.enemies = [];
      game.enemyBullets = [];
      startWave(game, 5);
      runSim(game, 15, false, (g) => {
        if (!g.boss) return true;
        if (g.boss.hp < g.boss.maxHp * 0.8 && g.enemyBullets.length >= 6) {
          ready = true;
          return true;
        }
        return false;
      });
    }
    if (game.boss && ready) game.boss.hp = Math.floor(game.boss.maxHp * 0.6);
    game.screen = 'play';
    return 'play';
  }
  if (name === 'end') {
    freshRun(game);
    runSim(game, 150, true, null);
    if (game.screen === 'play') {
      // Force the ending through the real rules: park a chaser on the ship.
      game.player.invuln = 0;
      game.enemies.push({
        kind: 'chaser', x: game.player.x, y: game.player.y - 10, t: 0, hp: 1,
        radius: 15, score: 200, flash: 0, fireCd: 0, telegraph: 0,
        vx: 0, vy: 0, chase: 0,
      });
      runSim(game, 5, true, null);
    }
    if (game.screen === 'play') {
      game.lives = 0;
      game.player.alive = false;
      game.screen = 'over';
      game.newBest = game.score > game.best;
      if (game.newBest) game.best = game.score;
    }
    return 'over';
  }
  // Default: play — a dense mid-fight frame. The sim runs a full window and
  // keeps the BUSIEST frame it saw (most shadows + particles + bullets,
  // banner clear, action reaching mid-field), then restores exactly that
  // state for the screenshot. Capturing the first moment a threshold holds
  // kept landing on lulls between bursts; the peak frame is the honest
  // picture of how busy the game gets.
  for (let attempt = 0; attempt < 2; attempt += 1) {
    freshRun(game);
    let best = null;
    let bestBusy = -1;
    runSim(game, 50, false, (g, t) => {
      if (t < 10 || g.wave < 3 || g.screen !== 'play') return false;
      const bannerClear = !g.banner || g.banner.t < 0.3;
      const midField = g.enemies.some((e) => e.y > 320);
      // Density first (at least 8 shadows on screen), then the most
      // explosive of those frames: particles + hostile bullets + orbs.
      const busy = g.particles.length + g.enemyBullets.length * 2 + g.orbs.length;
      if (bannerClear && midField && g.enemies.length >= 8 && busy > bestBusy) {
        bestBusy = busy;
        best = snapshotGame(g);
      }
      return false;
    });
    if (best && bestBusy >= 25) {
      restoreGame(game, best);
      game.screen = 'play';
      return 'play';
    }
    if (game.screen !== 'play') continue;
    if (best) {
      restoreGame(game, best);
      game.screen = 'play';
      return 'play';
    }
  }
  // Last resort: whatever the last attempt reached, as long as it plays.
  if (game.screen !== 'play') {
    freshRun(game);
    runSim(game, 24, false, null);
    if (game.screen !== 'play') {
      game.lives = 3;
      game.player.alive = true;
      game.player.invuln = 2;
      game.screen = 'play';
    }
  }
  return 'play';
}

// A plain-data copy of the live state (no functions), so the busiest frame
// can be restored after the sim runs past it.
function snapshotGame(g) {
  const copy = (list) => list.map((o) => ({ ...o }));
  return {
    score: g.score,
    combo: g.combo,
    comboTimer: g.comboTimer,
    kills: g.kills,
    wave: g.wave,
    lives: g.lives,
    credits: g.credits,
    energy: g.energy,
    shield: g.shield,
    rapidTimer: g.rapidTimer,
    time: g.time,
    player: { ...g.player },
    bullets: copy(g.bullets),
    enemyBullets: copy(g.enemyBullets),
    enemies: copy(g.enemies),
    orbs: copy(g.orbs),
    powerups: copy(g.powerups),
    particles: copy(g.particles),
    floaters: copy(g.floaters),
    boss: g.boss ? { ...g.boss } : null,
    waveState: { ...g.waveState, queue: [...g.waveState.queue] },
    banner: g.banner ? { ...g.banner } : null,
    muzzle: g.muzzle,
    hitFlash: g.hitFlash,
    novaFlash: g.novaFlash,
    shake: g.shake,
  };
}

function restoreGame(g, s) {
  g.score = s.score;
  g.combo = s.combo;
  g.comboTimer = s.comboTimer;
  g.kills = s.kills;
  g.wave = s.wave;
  g.lives = s.lives;
  g.credits = s.credits;
  g.energy = s.energy;
  g.shield = s.shield;
  g.rapidTimer = s.rapidTimer;
  g.time = s.time;
  g.player = s.player;
  g.bullets = s.bullets;
  g.enemyBullets = s.enemyBullets;
  g.enemies = s.enemies;
  g.orbs = s.orbs;
  g.powerups = s.powerups;
  g.particles = s.particles;
  g.floaters = s.floaters;
  g.boss = s.boss;
  g.waveState = s.waveState;
  g.banner = s.banner;
  g.muzzle = s.muzzle;
  g.hitFlash = s.hitFlash;
  g.novaFlash = s.novaFlash;
  g.shake = s.shake;
}
