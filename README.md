# Gobble Dash — Thanksgiving Escape

[![Make.fun](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![Rank](https://make.fun/badge/turkey-run-game-01/bangpateng/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![Reward](https://make.fun/badge/turkey-run-game-01/bangpateng/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

A turkey escape game for the [make.fun turkey-run-game-01 bounty](https://make.fun/bounty/turkey-run-game-01).
You are the turkey. Thanksgiving is coming, the farmer is behind you with a
pitchfork, and the farm is full of glowing ovens and falling carving knives.
Outrun him for 1000 m and you escape — get caught, and you are dinner.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any static
server). No network, no build step, no files outside `game/`.

- **← → / A D** — steer (slower / faster)
- **SPACE / ↑ / W** — jump, twice in the air
- **SHIFT** — feather dash: a burst of speed that shoves the farmer back
- **P** — pause · **M** — mute

Corn scores 50, feathers refill your dash, and every metre scores too.
Three lives: a knife or an oven costs one and leaves you stumbling while the
farmer closes in. The farmer's gap meter at the bottom shows how close he is —
when it turns red, run.

The farm changes as you run: the farmyard, then the barn lane, then the
kitchen approach, where the ovens come thick and fast. Sound is synthesized
live with WebAudio; there are no audio files.

## Layout

- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to the output
  directory and writes `dossier.json` with `buildDossier`.
- `game/index.html` — the page shell (1280×720 canvas).
- `game/src/` — the game's own source, one file per job: `config` (tuning +
  palette), `rng` (seeded random), `input`, `audio` (WebAudio synth),
  `turkey` (player), `farmer` (chaser), `obstacles` (ovens, knives, corn,
  feathers), `scenery` (parallax farm), `render` (HUD and menus), `main`
  (loop and state machine).
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `screenshots/` — four real renders of the game's own code: title, mid-run,
  near-escape, and the escaped end screen.

## License

MIT — see `LICENSE`.
