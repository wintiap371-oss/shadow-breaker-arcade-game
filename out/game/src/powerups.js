// SHADOW BREAKER — energy orbs and power-ups. Kills drop cyan orbs that
// drift, magnetise to the ship and fill the NOVA meter; tougher kills
// sometimes drop a power-up: shield, rapid fire, or a rare extra life.
import { COMBAT, PALETTE, VIEW } from './config.js';
import { chance, range } from './rng.js';
import { sfx } from './audio.js';

export function spawnOrb(game, x, y) {
  game.orbs.push({
    x,
    y,
    vx: range(game.rng, -40, 40),
    vy: range(game.rng, 20, 70),
    t: range(game.rng, 0, Math.PI * 2),
    radius: 8,
  });
}

export function spawnPowerup(game, x, y) {
  const roll = game.rng();
  const kind = roll < 0.42 ? 'shield' : roll < 0.82 ? 'rapid' : 'life';
  game.powerups.push({ kind, x, y, vy: 55, t: 0, radius: 15 });
}

export function maybeDrop(game, enemy) {
  spawnOrb(game, enemy.x, enemy.y);
  if (chance(game.rng, 0.45)) spawnOrb(game, enemy.x + 14, enemy.y - 8);
  const p = enemy.kind === 'tank' ? 0.6 : enemy.kind === 'shooter' ? 0.22 : 0.08;
  if (chance(game.rng, p)) spawnPowerup(game, enemy.x, enemy.y);
}

export function stepOrbs(game, dt) {
  const { player } = game;
  for (const o of game.orbs) {
    o.t += dt;
    o.x += o.vx * dt;
    o.y += o.vy * dt;
    o.vy = Math.min(o.vy + 30 * dt, 90);
    if (player.alive) {
      const dx = player.x - o.x;
      const dy = player.y - o.y;
      const d = Math.hypot(dx, dy);
      if (d < COMBAT.orbMagnetRadius && d > 1) {
        const pull = 520 * (1 - d / COMBAT.orbMagnetRadius);
        o.x += (dx / d) * pull * dt;
        o.y += (dy / d) * pull * dt;
      }
      if (d < COMBAT.orbCollectRadius) {
        o.dead = true;
        game.energy = Math.min(100, game.energy + COMBAT.energyPerOrb);
        game.score += 10;
        game.particles.push({
          kind: 'spark', x: o.x, y: o.y, vx: 0, vy: -40,
          life: 0.3, maxLife: 0.3, size: 4, color: PALETTE.cyan,
        });
        sfx.orb();
      }
    }
    if (o.x < 12 || o.x > VIEW.width - 12) o.vx *= -1;
  }
  game.orbs = game.orbs.filter((o) => !o.dead && o.y < VIEW.height + 20);
}

export function stepPowerups(game, dt) {
  const { player } = game;
  for (const p of game.powerups) {
    p.t += dt;
    p.y += p.vy * dt;
    if (player.alive) {
      const d = Math.hypot(player.x - p.x, player.y - p.y);
      if (d < 30) {
        p.dead = true;
        applyPowerup(game, p.kind);
      }
    }
  }
  game.powerups = game.powerups.filter((p) => !p.dead && p.y < VIEW.height + 30);
}

function applyPowerup(game, kind) {
  if (kind === 'shield') {
    game.shield = true;
    game.banner = { text: 'SHIELD UP', sub: 'One free hit — make it count', t: 1.4 };
  } else if (kind === 'rapid') {
    game.rapidTimer = 8;
    game.banner = { text: 'RAPID FIRE', sub: 'Double shots for 8 seconds', t: 1.4 };
  } else {
    game.lives = Math.min(5, game.lives + 1);
    game.banner = { text: '+1 LIFE', sub: 'A rare gift from the dark', t: 1.4 };
  }
  game.score += 50;
  sfx.powerup();
}

export function drawOrb(ctx, o) {
  ctx.save();
  ctx.translate(o.x, o.y + Math.sin(o.t * 4) * 2);
  ctx.shadowColor = PALETTE.cyan;
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#0e7490';
  ctx.beginPath();
  ctx.arc(0, 0, o.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#cffafe';
  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawPowerup(ctx, p) {
  ctx.save();
  ctx.translate(p.x, p.y + Math.sin(p.t * 3) * 3);
  const colors = { shield: PALETTE.cyan, rapid: PALETTE.gold, life: PALETTE.red };
  const labels = { shield: 'S', rapid: '⚡', life: '♥' };
  ctx.shadowColor = colors[p.kind];
  ctx.shadowBlur = 16;
  ctx.fillStyle = '#12081f';
  ctx.strokeStyle = colors[p.kind];
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = colors[p.kind];
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(labels[p.kind], 0, 1);
  ctx.restore();
}
