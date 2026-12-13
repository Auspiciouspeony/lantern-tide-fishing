# lantern-tide-fishing

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/Auspiciouspeony/lantern-tide-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/Auspiciouspeony/lantern-tide-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Lantern Tide** — an original dawn-pier fishing game that plays offline in a desktop browser, with every pixel painted and every sound synthesized in code.

Hold to charge a cast and release in the gold band to land in the feeding lane. Nibbles tease you; when the bobber plunges, strike fast. Then the real fight: hold to reel, but ease off and lean against the fish when it runs or leaps, because red tension snaps the line. Four spots (Dawn Pier, Reed Bend, Deep Channel, Lantern Rocks), four baits, drifting weather and a clock that turns dawn into lantern-lit dusk all change which of the 12 journal species bite — the legendary Tide King only rises at dusk, on a glow lure, among the rocks. Coins from the day log buy tackle that genuinely changes play: rod tension caps, reel speed, line stretch, cooler value and dusk lanterns. Beat the daily coin goal, fill the journal, chase your records.

- Keyboard, mouse and touch; synthesized WebAudio (water, splashes, reel clicks, catch chimes)
- Pure engine (`game/src/engine.js`) shared by the browser shell and a headless balance bot (`tests/bot.mjs`, 300 simulated days)
- No dependencies, no network requests, no image or audio files

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Hand the entry in (copies `game/` + `screenshots/` to `out/` and writes the dossier):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=wa0stw5e&utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
