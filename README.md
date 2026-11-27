# turkey-run-20261127

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/mumun110795/turkey-run-20261127/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/mumun110795/turkey-run-20261127/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

**The Great Gobble Getaway** — a Thanksgiving turkey escape game. One turkey, one
farmer, one thousand metres to freedom, across three stages: the farmyard at dawn,
the barn, and the Thanksgiving kitchen.

Run, jump and duck at three paces; dive into hay bales to break the farmer's line
of sight and watch him drop from CHASE into a visible SEARCH — unless he saw you go
in, in which case he CORNERS the bale and starts a patience countdown, glance by
glance, before he pokes you out. Dodge fences, crates, pitchforks and low beams in
the yard and barn; in the kitchen the ovens breathe fire on a telegraphed cycle and
carving knives rain from the pan rail. Corn is score, near misses are score, and
the run ends two ways: caught (the table was set, the oven was warm) or escaped
through the open gate at 1000 m — both with full run stats and a restart.

Everything is hand-drawn on one canvas with hand-written code: no library, no
network, no assets — open `game/index.html` offline and play. The simulation is a
fixed 1/60 step, seeded per run, and split into single-job modules under
`game/src/` (`turkey.js`, `farmer.js`, `hazards.js`, `stages.js`, `hud.js`,
`audio.js`, …). `shots.json` lists the staged scenes behind the screenshots in
`screenshots/`, each a real render of the game's own code.

## Run it

```sh
node main.ts   # writes game/, screenshots/ and dossier.json into /output (or $MAKEFUN_OUTPUT_DIR)
# then serve the output's game/ folder with any static server and open index.html
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=vdsf53gd&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
