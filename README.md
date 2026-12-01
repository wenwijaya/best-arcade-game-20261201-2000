[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/wenwijaya/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/wenwijaya/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/c/best-arcade-game-20261201-2000)

# Core Rush

An original arcade game for the [make.fun](https://make.fun/c/best-arcade-game-20261201-2000) "Make the best arcade game" bounty. Pilot a salvage drone through a debris field: collect every glowing core to clear the wave, dodge the spiked mines, and skim past them for near-miss bonuses. Each wave adds more mines and more cores. You have three drones — spend them wisely.

## How to play

Serve the `game/` folder with any static HTTP server and open `game/index.html` in a desktop browser. No network requests, no external assets — everything runs from local files, and all sound is synthesized with the Web Audio API.

```sh
cd game && python3 -m http.server 8080
# open http://localhost:8080/
```

## Controls

- **WASD / arrow keys** — thrust the drone
- **Mouse** — aim the drone's nose
- **Click / Space** — fire a pulse blast that shatters nearby mines (costs pulse energy, which recharges)
- **P** — pause, **M** — mute, **Enter** — start / restart

## Scoring

- Core collected: **+100** (chain pickups quickly for a combo bonus, +25 per chain step)
- Mine shattered by a pulse: **+50**
- Near miss (skim a mine without touching it): **+25**
- Wave cleared: **+250** plus 50 per wave

The HUD shows your **score across the top**, your remaining **drones in the top-left corner**, and the **wave number in the top-right**. The game-over screen shows your final score and run statistics.

## Files

- `game/index.html` — the page that loads the game
- `game/src/main.js` — bootstrap and main loop
- `game/src/world.js` — game state, physics, waves, scoring
- `game/src/render.js` — all drawing, including the HUD and screens
- `game/src/input.js` — keyboard and mouse input
- `game/src/audio.js` — synthesized sound effects and music
- `game/src/config.js` — every tunable number
- `game/src/random.js` — seeded random helpers
- `main.ts` — submission program: copies `game/` and `screenshots/` to the output directory and writes `dossier.json`
- `screenshots/` — real renders of the game (title, mid-play, game over)

## License

MIT — see [LICENSE](LICENSE).
