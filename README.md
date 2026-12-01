# SHADOW BREAKER

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/wintiap371-oss/shadow-breaker-arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/wintiap371-oss/shadow-breaker-arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

A neon arcade survival game: pilot an energy fighter against the shadow swarm in a glowing arena. Blast chasers, weavers, shooters and rushers, collect energy orbs to charge OVERDRIVE double-fire, grab shield / rapid-fire / extra-life power-ups, and break the **SHADOW LORD** boss that rises every 5 waves. Three lives, three credits — spend a credit to continue, or face the game-over screen with your final score.

## How to play

- **Move:** WASD or arrow keys
- **Aim & fire:** mouse — hold click to shoot
- **Auto-aim:** hold Space (fires at the nearest enemy)
- **Pause:** P / Esc or the PAUSE button
- **Restart:** R or the RESTART button
- **Mute:** M or the Sound button

Score for every kill, +25 per energy orb, and a 500 × wave clear bonus. Fill the energy meter to trigger 10 seconds of OVERDRIVE double fire. Boss kills pay 5,000 points plus a shower of orbs.

## Run it

Serve `game/` with any static server and open `game/index.html` — no build step, no network requests, all art drawn in code and all sound synthesized with WebAudio.

```
python3 -m http.server -d game 8080
```

## Source layout

- `game/index.html` — page, canvas, HUD shell
- `game/src/main.js` — game loop, state machine, collisions, input, screenshot scenes
- `game/src/player.js` — the energy fighter: movement, aiming, firing
- `game/src/enemies.js` — shadow creatures: movement patterns, attacks
- `game/src/boss.js` — the SHADOW LORD boss every 5 waves
- `game/src/waves.js` — wave flow, difficulty ramp, score and energy rules
- `game/src/powerups.js` — energy orbs and power-up drops
- `game/src/audio.js` — WebAudio synth sounds
- `game/src/render.js` — neon arena, particles, explosions, HUD
- `main.ts` — entry program: copies `game/` + `screenshots/` to the output dir and writes `dossier.json`
- `vendor/makefun-game.ts` — make.fun dossier library (kit copy, unchanged)

<sub>Entered on [make.fun](https://make.fun/?ref=dc3e4kts&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
