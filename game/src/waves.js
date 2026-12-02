// SHADOW BREAKER — waves: the spawn budget, the mix of enemy kinds per
// wave, the clear bonus, and the boss every 5th wave. Difficulty rises in
// a readable way: more shadows, faster shadows, new kinds, then a boss.
import { VIEW, WAVES } from './config.js';
import { chance, pick, range } from './rng.js';
import { makeBoss } from './boss.js';
import { makeEnemy } from './enemies.js';
import { sfx } from './audio.js';

export function makeWaveState() {
  return { queue: [], spawnTimer: 0, breather: 0, announced: false };
}

function kindForWave(rng, wave) {
  const pool = ['mite', 'mite', 'weaver', 'weaver'];
  if (wave >= 2) pool.push('chaser', 'shooter');
  if (wave >= 3) pool.push('tank', 'chaser');
  if (wave >= 4) pool.push('shooter', 'weaver');
  return pick(rng, pool);
}

export function startWave(game, wave) {
  game.wave = wave;
  const ws = game.waveState;
  ws.queue = [];
  ws.spawnTimer = 0.6;
  ws.breather = 0;
  ws.announced = false;
  if (wave % WAVES.bossEvery === 0) {
    game.boss = makeBoss(wave, game.rng);
    game.banner = { text: `WAVE ${wave} — BOSS`, sub: 'The SHADOW LORD approaches…', t: 2.6 };
    sfx.bossWarn();
    return;
  }
  const budget = WAVES.baseBudget + WAVES.budgetPerWave * wave;
  for (let i = 0; i < budget; i += 1) ws.queue.push(kindForWave(game.rng, wave));
  game.banner = {
    text: `WAVE ${wave}`,
    sub: pick(game.rng, [
      'Shooters take aim — keep moving!',
      'The swarm thickens — watch the gaps!',
      'Chasers hunt in packs — stay sharp!',
      'Tanks incoming — focus fire!',
    ]),
    t: 2.2,
  };
}

export function stepWaves(game, dt) {
  const ws = game.waveState;
  if (ws.breather > 0) {
    ws.breather -= dt;
    if (ws.breather <= 0) startWave(game, game.wave + 1);
    return;
  }
  if (ws.queue.length > 0) {
    ws.spawnTimer -= dt;
    const cap = Math.min(WAVES.maxConcurrent, 10 + 2 * game.wave);
    if (ws.spawnTimer <= 0 && game.enemies.length < cap) {
      ws.spawnTimer = WAVES.spawnInterval * range(game.rng, 0.75, 1.25);
      const kind = ws.queue.shift();
      const x = range(game.rng, 50, VIEW.width - 50);
      game.enemies.push(makeEnemy(kind, x, range(game.rng, -70, -30), game.rng, game.wave));
    }
    return;
  }
  // Wave is clear when the queue is empty and nothing hostile is left.
  const bossWave = game.wave % WAVES.bossEvery === 0;
  const hostileLeft = game.enemies.length > 0 || (bossWave && game.boss);
  if (!hostileLeft && !ws.announced) {
    ws.announced = true;
    const bonus = WAVES.clearBonusPerWave * game.wave;
    game.score += bonus;
    game.banner = { text: `WAVE ${game.wave} CLEAR`, sub: `Bonus +${bonus} — next wave incoming`, t: 2.0 };
    sfx.waveClear();
    ws.breather = WAVES.breatherSeconds;
  }
  // A boss wave with no boss left also spawns a few stragglers to mop up.
  if (bossWave && !game.boss && game.enemies.length === 0 && ws.queue.length === 0 && !ws.announced) {
    for (let i = 0; i < 3; i += 1) ws.queue.push('mite');
  }
}

export function dropChanceBonus(game) {
  return chance(game.rng, 0.12);
}
