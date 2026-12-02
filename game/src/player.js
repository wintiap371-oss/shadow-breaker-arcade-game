// SHADOW BREAKER — the player ship: movement, aiming, firing, the NOVA
// bomb, and its neon drawing with engine trail. It never knows about
// waves or scoring; it only moves, shoots and reports hits.
import { PALETTE, PLAYER, VIEW } from './config.js';
import { sfx } from './audio.js';

export function makePlayer() {
  return {
    x: VIEW.width / 2,
    y: VIEW.height - 110,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    fireCd: 0,
    invuln: 0,
    alive: true,
    trailTimer: 0,
  };
}

export function resetPlayer(player) {
  player.x = VIEW.width / 2;
  player.y = VIEW.height - 110;
  player.vx = 0;
  player.vy = 0;
  player.angle = -Math.PI / 2;
  player.fireCd = 0;
  player.invuln = 0;
  player.alive = true;
}

function nearestEnemy(enemies, boss, x, y) {
  let best = null;
  let bestD = Infinity;
  const consider = (ex, ey) => {
    const d = (ex - x) * (ex - x) + (ey - y) * (ey - y);
    if (d < bestD) {
      bestD = d;
      best = { x: ex, y: ey };
    }
  };
  for (const e of enemies) consider(e.x, e.y);
  if (boss) consider(boss.x, boss.y);
  return best;
}

export function stepPlayer(game, dt) {
  const { input, player } = game;
  if (!player.alive) return;
  const speed = PLAYER.speed;
  let mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const len = Math.hypot(mx, my);
  if (len > 0) {
    mx /= len;
    my /= len;
  }
  player.vx = mx * speed;
  player.vy = my * speed;
  player.x = Math.min(VIEW.width - 24, Math.max(24, player.x + player.vx * dt));
  player.y = Math.min(VIEW.height - 24, Math.max(90, player.y + player.vy * dt));

  // Aim: mouse when the mouse is firing, otherwise auto-aim at the nearest
  // shadow. The ship's nose always points where the next shot goes.
  const target = input.mouseDown
    ? { x: input.mouseX, y: input.mouseY }
    : nearestEnemy(game.enemies, game.boss, player.x, player.y);
  if (target) player.angle = Math.atan2(target.y - player.y, target.x - player.x);

  player.fireCd -= dt;
  if (player.invuln > 0) player.invuln -= dt;
  const interval = game.rapidTimer > 0 ? PLAYER.rapidFireInterval : PLAYER.fireInterval;
  if (input.fire && player.fireCd <= 0) {
    player.fireCd = interval;
    const spread = game.rapidTimer > 0 ? 2 : 1;
    for (let i = 0; i < spread; i += 1) {
      const a = player.angle + (spread === 2 ? (i === 0 ? -0.09 : 0.09) : 0);
      game.bullets.push({
        x: player.x + Math.cos(a) * 22,
        y: player.y + Math.sin(a) * 22,
        vx: Math.cos(a) * PLAYER.bulletSpeed,
        vy: Math.sin(a) * PLAYER.bulletSpeed,
        radius: PLAYER.bulletRadius,
        damage: 1,
      });
    }
    game.muzzle = 0.06;
    sfx.shoot();
  }

  // Engine trail: a fading cyan spark every few frames while moving.
  player.trailTimer -= dt;
  if (player.trailTimer <= 0 && (mx !== 0 || my !== 0)) {
    player.trailTimer = 0.03;
    game.particles.push({
      kind: 'trail',
      x: player.x - Math.cos(player.angle) * 16,
      y: player.y - Math.sin(player.angle) * 16,
      vx: -player.vx * 0.08,
      vy: -player.vy * 0.08,
      life: 0.35,
      maxLife: 0.35,
      size: 5,
      color: PALETTE.cyan,
    });
  }
}

export function drawPlayer(ctx, game) {
  const { player } = game;
  if (!player.alive) return;
  if (player.invuln > 0 && Math.floor(player.invuln * 12) % 2 === 0) return; // blink
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(player.angle + Math.PI / 2);
  ctx.shadowColor = PALETTE.cyan;
  ctx.shadowBlur = 22;
  // Hull: a sharp dart, cyan body with a white-hot core.
  ctx.fillStyle = '#0891b2';
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(13, 12);
  ctx.lineTo(5, 7);
  ctx.lineTo(0, 11);
  ctx.lineTo(-5, 7);
  ctx.lineTo(-13, 12);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ecfeff';
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.lineTo(6, 8);
  ctx.lineTo(0, 5);
  ctx.lineTo(-6, 8);
  ctx.closePath();
  ctx.fill();
  // Cockpit jewel.
  ctx.fillStyle = PALETTE.white;
  ctx.beginPath();
  ctx.arc(0, -4, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Shield ring: one free hit, drawn so the player can see it is armed.
  if (game.shield) {
    ctx.save();
    ctx.strokeStyle = 'rgba(165, 243, 252, 0.85)';
    ctx.lineWidth = 2;
    ctx.shadowColor = PALETTE.cyan;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(player.x, player.y, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}
