# Tidebell Vale

[![make.fun](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/c/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/fadil286/tidebell-vale/rank.svg)](https://make.fun/c/best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/fadil286/tidebell-vale/reward.svg)](https://make.fun/c/best-open-world-game-20261224-0000)

An open-world sailing game in one flooded valley, built for
[make.fun](https://make.fun/c/best-open-world-game-20261224-0000).

The flood took the roads and left the water. You are the keeper: sail a
paper boat across a 3800×2800 vale, step ashore on eleven islands, and
relight seven beacons in route order — Windmill Village, Crystal Grove,
the Sunken Bell, Whalebone Shore, Rainbow Falls, Ember Peak, and at last
the Tidebell Light, whose bell you ring to finish.

- **Open world** — eleven named islands (a windmill village, a crystal
  grove, a sunken bell, a whale skeleton, rainbow falls, a smoking
  volcano, a lantern orchard, a giant turtle, a frostcap, the lighthouse),
  free to cross in any order, on foot or by boat.
- **A route and a task** — a golden dotted route and compass always point
  to the next dark beacon; the minimap and full map (Tab) show the whole
  sailing route, lit and unlit beacons, and your place in the vale.
- **People and treasure** — six islanders to talk to, twelve hidden star
  shells, crabs on the sand, birds overhead, and a harp-and-water
  soundtrack synthesised live with WebAudio. No image or audio files:
  every island, beam and paper fold is drawn with canvas shapes.

## Play

Open `game/index.html` in a desktop browser — no build step, no network.
Or serve it locally:

```sh
node serve.ts
# http://localhost:8080
```

- **WASD / arrows** — walk or sail; **Shift** — run / fair wind.
- **E** — board the boat, step ashore in the shallows, talk, light a
  beacon, ring the Tidebell.
- **Tab** — full map. **P** — pause. **N** — sound on/off. **R** — sail
  again after the bell.

Source is split by job: `game/src/world.js` (the vale as data),
`art.js` (every drawn thing), `audio.js` (synthesised sound) and
`main.js` (state, input, HUD, map).

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

That copies `game/` and `screenshots/` to `out/` and writes
`out/dossier.json` with the kit's vendored `buildDossier`.

MIT licensed — see `LICENSE`.
