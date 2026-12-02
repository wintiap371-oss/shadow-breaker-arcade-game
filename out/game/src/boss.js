// SHADOW BREAKER — the SHADOW LORD, the boss of every 5th wave. A big
// horned shadow head with a named HP bar, four telegraphed attacks, and a
// dramatic entrance. Beating it pays the wave's biggest bonus.
import { BOSS, PALETTE, VIEW } from './config.js';
import { range } from './rng.js';
import { fireRadial } from './enemies.js';
import { sfx } from './audio.js';

export function makeBoss(wave, rng) {
  const tier = Math.floor(wave / 5);
  const hp = BOSS.baseHp + BOSS.hpPerTier * (tier - 1);
  return {
    kind: 'boss',
    x: VIEW.width / 2,
    y: -90,
    targetY: 170,
    t: 0,
    hp,
    maxHp: hp,
    radius: BOSS.radius,
    attackTimer: 1.2,
    attackIndex: 0,
    flash: 0,
    entering: true,
    summonCd: 0,
  };
}

export function stepBoss(game, dt) {
  const boss = game.boss;
  if (!boss) return;
  boss.t += dt;
  if (boss.flash > 0) boss.flash -= dt;
  if (boss.entering) {
    boss.y += (boss.targetY - boss.y) * dt * 2.2;
    if (Math.abs(boss.y - boss.targetY) < 4) {
      boss.entering = false;
      boss.y = boss.targetY;
    }
    return;
  }
  // Slow menacing sweep across the top of the arena.
  boss.x = VIEW.width / 2 + Math.sin(boss.t * 0.55) * 380;
  boss.y = boss.targetY + Math.sin(boss.t * 1.3) * 26;

  boss.attackTimer -= dt;
  if (boss.attackTimer <= 0) {
    boss.attackIndex = (boss.attackIndex + 1) % 4;
    boss.attackTimer = boss.attackIndex === 3 ? 2.6 : 1.8;
    const p = game.player;
    if (boss.attackIndex === 0) {
      // Radial burst: a full ring of shadow bolts.
      fireRadial(game, boss, 14, 175);
      sfx.bossWarn();
    } else if (boss.attackIndex === 1) {
      // Aimed fan: five bolts at the player's current spot.
      const a = Math.atan2(p.y - boss.y, p.x - boss.x);
      for (let i = -2; i <= 2; i += 1) {
        const ang = a + i * 0.14;
        game.enemyBullets.push({
          x: boss.x,
          y: boss.y + 40,
          vx: Math.cos(ang) * 260,
          vy: Math.sin(ang) * 260,
          radius: 7,
        });
      }
      sfx.bossWarn();
    } else if (boss.attackIndex === 2) {
      // Summon: three mites drop in from the boss.
      for (let i = 0; i < 3; i += 1) {
        game.enemies.push({
          kind: 'mite',
          x: boss.x + (i - 1) * 70,
          y: boss.y + 50,
          t: range(game.rng, 0, 6),
          hp: 1,
          radius: 15,
          score: 100,
          flash: 0,
          fireCd: 0,
          telegraph: 0,
          vx: 0,
          vy: range(game.rng, 70, 110),
          wobble: 50,
        });
      }
    } else {
      // Sweep: two quick side fans while it crosses the arena.
      fireRadial(game, boss, 8, 200);
    }
  }
  if (boss.hp <= 0) game.boss = null;
}

export function drawBoss(ctx, boss) {
  ctx.save();
  ctx.translate(boss.x, boss.y);
  const pulse = 1 + Math.sin(boss.t * 3) * 0.04;
  ctx.scale(pulse, pulse);
  ctx.shadowColor = PALETTE.magenta;
  ctx.shadowBlur = 34;
  // Horns.
  ctx.fillStyle = '#1a051f';
  ctx.strokeStyle = PALETTE.magenta;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-52, -38);
  ctx.quadraticCurveTo(-88, -96, -58, -108);
  ctx.quadraticCurveTo(-66, -66, -34, -52);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(52, -38);
  ctx.quadraticCurveTo(88, -96, 58, -108);
  ctx.quadraticCurveTo(66, -66, 34, -52);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Head: a heavy shadow skull.
  ctx.beginPath();
  ctx.moveTo(0, -62);
  ctx.bezierCurveTo(52, -62, 66, -18, 58, 22);
  ctx.bezierCurveTo(52, 52, 26, 66, 0, 66);
  ctx.bezierCurveTo(-26, 66, -52, 52, -58, 22);
  ctx.bezierCurveTo(-66, -18, -52, -62, 0, -62);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  // Burning eyes.
  ctx.fillStyle = '#ff2d55';
  ctx.shadowColor = '#ff2d55';
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.moveTo(-34, -16);
  ctx.lineTo(-10, -10);
  ctx.lineTo(-32, 4);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(34, -16);
  ctx.lineTo(10, -10);
  ctx.lineTo(32, 4);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  // Teeth.
  ctx.fillStyle = '#f8fafc';
  for (let i = 0; i < 5; i += 1) ctx.fillRect(-25 + i * 11, 30, 7, 12);
  // Hit flash: a faint white wash, never a solid disc that hides the head.
  if (boss.flash > 0) {
    ctx.globalAlpha = Math.min(0.35, boss.flash * 3);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, BOSS.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
