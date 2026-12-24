# open-world-game-makefun

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/15315980484c-lgtm/open-world-game-makefun/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/15315980484c-lgtm/open-world-game-makefun/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

**Emberfall Vale** — a complete 2D top-down open-world adventure in a single static page (no libraries, no network requests, plays offline in desktop Chrome). A 4800×3600 vale with four biomes — Meadow, Pinewood, Sunflats and Frostfields — split by Lake Miren and joined by roads and the Long Bridge. Walk or drive the buggy across the whole map, follow the quest chain from Lumenford Village to Frostgate Keep, gather ember shards and frost crystals, talk to six named NPCs, discover six landmarks, and light the beacon. Day/night cycle, rain and snow, a minimap and full map with a dashed route to your objective, click-to-set waypoints, health/stamina, coins, XP and levels, title screen, pause and a win screen.

## How to play

- **WASD / arrow keys** — move (on foot) · **Shift** — sprint
- **E** — talk to NPCs, drive / leave the buggy, light the beacon
- **W/S + A/D** — throttle, brake/reverse and steer while driving
- **M** — full map with route (click the map to set a waypoint) · **mouse wheel** — zoom
- **P / Esc** — pause · **Enter** — start · **R** — play again after winning

Follow the golden marker and the quest tracker at the top of the screen: speak to Elder Maren, gather 5 ember shards in Embergrove, drive to Pinewatch Tower, cross the Long Bridge to deliver a parcel to Sable at the Sunspire Ruins, gather 4 frost crystals in the Frostfields, then light the beacon at Frostgate Keep.

Screenshot scenes are deterministic: open `game/index.html?shot=world`, `?shot=map`, `?shot=quest` or `?shot=vehicle`.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
# hand-in check: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=77waes8n&utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>
