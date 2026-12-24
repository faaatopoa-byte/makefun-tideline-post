# TIDELINE POST — Archipelago Courier

[![make.fun bounty](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/faaatopoa-byte/makefun-tideline-post/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/faaatopoa-byte/makefun-tideline-post/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)

An open-world courier game on the island of **Selaras**. Six towns — Port Luma, Sawah Kencana,
Rimba Tua, Pasir Sembilan, Bara Kawah and Salju Abadi — are linked by a road ring, a river with
bridges, and a sail-able coast, across seven biomes: beach, forest, rice terraces, desert,
volcanic ash, snowfield and swamp. Eight landmarks (lighthouse, grand harbour, windmill, temple
of tides, waterfall, Mount Bara, the First Courier statue, clocktower) anchor a twelve-job
campaign: parcels, passengers, collections, photo runs, a checkpoint race and relighting the
lighthouse. 76 named islanders stroll, work, chat, fish and sweep; motorbikes, jeeps and
sailboats are parked around the island waiting for a driver.

Systems: quest tracker with dashed route in the world and on the minimap, dialog, inventory
satchel, garage/shop upgrades (engine, boots, satchel), stamina, coins/XP/levels, day–night
cycle with lamp glow and a sweeping lighthouse beam, rain and fog, a full island chart with fog
of exploration, campaign menu with progress, pause/help, and procedural WebAudio music and SFX.
Static and offline — plain canvas and ES modules, no network requests.

## Controls

- **WASD / arrow keys** — walk and steer
- **Shift** — sprint (uses stamina)
- **E** — talk, accept and deliver jobs, enter/leave vehicles, open garage/shop
- **Mouse** — lean the camera, click to interact; **wheel** zooms
- **M** — island chart · **Tab** — satchel · **1–4** — buy upgrades · **N** — mute · **Esc** — pause

## Run it

Serve the `game/` folder with any static server, e.g. `node serve.ts`, then open
http://localhost:8080 and press Enter. Screenshot scenes are staged with
`?shot=cover|map|vehicle|quest&seed=1`; `?autotest=1` runs a scripted playtest.

Entered in the make.fun bounty: https://make.fun/bounty/best-open-world-game-20261224-0000

MIT licensed.
