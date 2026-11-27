# turkey-run-game-01

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/DynastyJ5/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/DynastyJ5/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

A make.fun `turkey-run-game-01` entry by @dynasty: a complete, original turkey escape game
that runs in a desktop browser from static files, with no network request.

Thanksgiving is coming — and you are the main course. Outrun the farmer, jump his oven,
fences, hay bales and pumpkins, slide under his carving knife, grab corn, pie and golden
feathers, and reach the forest 1500 m away to escape. Every stumble lets the farmer gain;
three hits and you are caught.

## Run it

```sh
python3 -m http.server 8080 --directory game
# open http://localhost:8080
```

- **Space / ↑ / W / click** — jump (press again mid-air for a second jump)
- **↓ / S** — slide under the carving knife
- **P** — pause, **R** — restart, **M** — sound on/off

HUD: score, distance to the forest with a progress bar, three hearts, speed and best score.
Title screen, pause screen, and caught / escaped end screens with restart.

## Files

- `game/index.html` — the page; `game/src/` — the game, one job per file:
  `config.js` (tuning), `random.js` (seeded farm), `world.js` (rules), `input.js`
  (keyboard/mouse), `audio.js` (synthesised WebAudio sounds), `render.js` (all drawing),
  `shots.js` (screenshot scenes), `main.js` (boot and loop).
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to `/output` and writes
  `/output/dossier.json` with the vendored make.fun library.
- `screenshots/` — four real renders of the game's own code: title, mid-run over the oven,
  the farmer closing in on one heart, and the escape.
- `shots.json` — the `?shot=` scenes behind the screenshots.
- `vendor/makefun-game.ts` — the kit's copy, unchanged.

## License

MIT — see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=5pbajv8k&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
