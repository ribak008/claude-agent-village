# Changelog

All notable changes to this mod. Versions match `version` in `.claude-plugin/plugin.json`.

## Unreleased

## 0.13.0 — 2026-12-22

- `/agents-monitor stats` sums up the session: how many subagents there were and how they ended, their time at work, their tool calls, and which one worked most. Clearing the camp does not change it.

## 0.12.0 — 2026-12-22

- Themes: `/agents-monitor theme reef` takes the village under the sea. The Claude pets wear diving gear, swim along the current and wait in bubbles.

## 0.11.0 — 2026-12-22

- Languages: `/agents-monitor lang es` puts the pane, the maps with their signs, and the toasts in Spanish; `lang en` goes back. The choice is kept across sessions.

## 0.10.1 — 2026-12-22

- Pane: the version that is running, in small at the foot.

## 0.10.0 — 2026-12-22

- Map and cards: a running subagent that has used no tool for three minutes is told as quiet, with a `?` tag at its side and `quiet for 4m 12s` on its card, until its next tool. A tool that takes long does not count, nor does waiting for a subagent it sent.

## 0.9.0 — 2026-12-22

- Docs: the README shows both themes in motion; `scripts/film.ts` films them.
- Map and cards: families show. A subagent that sent others wears a crown, and those it sent carry a pennant, in the family's color; its card has the same mark.
- Map: subagents that run shell commands have a place of their own, the Forge in the village and the Engine Room in the neon city, which grew south to fit it. The crossroads keep every other tool.
- Map: subagents walk to their next place instead of appearing there, in both themes, and turn around on the way if they change tool again. The camp's party waits for them to arrive.
- Map: very long descriptions are cut in the tooltip, so they cannot push the drawing past its size limit.

## 0.8.0 — 2026-12-22

- Fix: a subagent put back to work after it ended is timed from then, and its new ending is announced and celebrated.
- The plugin has an icon: a house, half village and half neon city. `scripts/icon.ts` draws it.
- Map: for a few seconds after a subagent finishes, the camp celebrates: confetti in the village, fireworks in the neon city, and the subagent hops. A failed one lets off smoke, and sparks in the city.

## 0.7.0 — 2026-12-22

- Themes: `/agents-monitor theme neon` turns the village into a cyberpunk city where each subagent is a Claude pet, on the map and on its card; `/agents-monitor theme village` goes back. The choice is kept across sessions.
- Dev: GitHub Actions runs `claude plugin validate .` and `claude plugin test .` on every push and pull request; the README shows its badge.

## 0.6.0 — 2026-12-21

- Pane: **Clear camp** button in the header, shown once any subagent has finished. It takes the finished and failed subagents off the map and the list, and they stay off.
- Docs: the README opens with a screenshot of the village; `scripts/screenshot.ts` regenerates it.
- Dev: `scripts/map.ts`, pixel tools to edit the map art in `hooks/assets.ts` (decode to a grid and back, find, move and mend decorations).

## 0.5.0 — 2026-12-21

- Map: up to seven villagers per place. The three newest stand in front; up to four more wait a step behind them. Past seven, the label still counts the rest (`+N more here`).
- Map: the campfire crowd stands left of the fire so it stays in view; the dog moved to make room.
- Map: the hens peck on the grass by the road instead of standing on the house roofs.
- Map: flowers no longer sit on trees, roofs, market stalls or the fence. They grow in beds along the path to the gate, by the cave, the crystals and the houses; the cave roof and fence are mended where they were.

## 0.4.0 — 2026-12-21

- Toast when a subagent finishes or fails, with how long it took (`✓ Explore finished: Find usages in 45s`). Once per agent; never repeated after a reload.

## 0.3.0 — 2026-12-21

- Pane: each card shows how long its subagent has run, or how long it took once over (`45s`, `2m 14s`, `1h 3m`). The time moves on every 2 s while any subagent is live.
- Docs: `CLAUDE.md`, task list (`TASKS.md`, `docs/tasks/`), decisions log and this changelog.

## 0.2.0 — 2026-12-21

- Pane: summary header with a count per state and a bar of finished subagents.
- Pane: each subagent is a card colored by state, showing its place, what it is doing, tool count and last tool; busy ones first, children indented.
- Pane: friendlier empty state.
- Map: speech bubble over busy workers with the tool in use (`zZ` waiting, `✓` done, `!` failed).
- Map: colored ring at each worker's feet for its state.
- Map: occupancy badge on each sign.
- Map: smoke, sparks, pages and dust at busy places.
- Map: richer hover tooltip.
- Code: places and states in one shared table, `hooks/places.ts`.

## 0.1.0

- First release: subagents as villagers in a pixel-art village, with a list and a **View** button per subagent.
