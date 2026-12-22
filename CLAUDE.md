# Claude Agent Village

> **Working memory.** Start here, then open only what the work needs:
> - `TASKS.md` — the task list; each task has its own file in `docs/tasks/`. Read just the one in progress.
> - `CHANGELOG.md` — what changed; add to `Unreleased` when a task is done.
> - `docs/DECISIONS.md` — design decisions already made; don't reopen them without reason, and add new ones.
>
> Follow "Cómo trabajar una tarea" in `TASKS.md` to start and close a task.

A Claude Code mod (plugin `agent-monitor`) that shows the session's subagents as workers in an animated pixel-art village, in a pane beside the chat.

## Layout

- `hooks/register.tsx` — the hooks module: keeps the roster in the `agents` atom, opens the pane, registers `/agents-monitor`, and renders the pane (summary header, map, agent cards).
- `hooks/village.ts` — draws the map as two SVG strings (north and south halves).
- `hooks/stage.ts` — what the themes of Claude pets share: seats, walks, bubbles, marks. A theme gives it a `Stage`.
- `hooks/city.ts` — the `neon` theme, drawn all in code. `portrait()` is the pet on each card.
- `hooks/reef.ts` — the `reef` theme: its divers and what moves. `hooks/reef-art.ts` paints its scenery on a `hooks/canvas.ts` grid.
- `hooks/pets.ts`, `hooks/letters.ts`, `hooks/pixels.ts` — the bare pet, the letters of drawn signs, and tools for art in code.
- `hooks/words.ts` — every word the pane, maps and toasts say, in each language, the names of the places too. No text elsewhere.
- `hooks/walk.ts` — walks between places: the trail a row keeps, and the way left at a given moment. Each theme gives its roads as `STREETS`.
- `hooks/family.ts` — who sent whom: the crown and pennant on the map, and the same mark for the cards.
- `hooks/quiet.ts` — which agents have gone quiet, from the `calls` atom (open tool calls; never read it while drawing), and their tag.
- `hooks/stats.ts` — the session's summary, from the `past` atom: every agent that ended, written down once.
- `hooks/draw.ts` — what both maps share: SVG helpers, who gets a seat, bubble and tooltip text.
- `hooks/places.ts` — the single source of truth for themes, places (zones) and states (moods): icons, colors, and which tool sends an agent where. Map and list both read it.
- `hooks/assets.ts` — **generated** sprites and map art (Ninja Adventure, CC0) as vector paths. Do not edit by hand: change the map art with `scripts/map.ts`.
- `scripts/map.ts` — pixel tools for the map art: decode a half to a pixel grid and back, find, move and mend decorations. `bun scripts/map.ts check | render <dir> [grid] | free <dir> | flowers`.
- `scripts/screenshot.ts` — draws the village with sample subagents and saves `docs/images/village.png`, `neon.png` and `reef.png` for the README (`bun scripts/screenshot.ts`, needs Playwright). Rerun it when a map changes.
- `scripts/film.ts` — films the themes for the README, `docs/images/*.gif` (`bun scripts/film.ts [theme…]`, needs ffmpeg too). Rerun it when a map changes.
- `scripts/icon.ts` — draws `.claude-plugin/icon.png` (`bun scripts/icon.ts`).
- `types/index.d.ts` — the `$.state` contract (`AgentRow`).
- `.claude-plugin/` — `plugin.json` (the plugin) and `marketplace.json` (so it installs from this repo).

## Commands

```
claude plugin validate .
claude plugin test .
```

Neither checks types. To do so, run `tsc` with the options in the header of Claude Code's `claude-code.d.ts` (the `plugin-authoring` skill says where it is), with a `tsconfig.json` kept outside the repo that includes that file, `hooks` and `types`.

Run both before committing. GitHub runs them too on every push and pull request (`.github/workflows/test.yml`); check it is green before pushing to `main`. Tests live next to the code as `hooks/*.test.tsx`.

## Rules for the map

- Each half must stay under 131072 bytes: one `Svg` element may not be larger. A test checks it with every place full; run it after adding anything to the drawing.
- Pure vector only: a pane strips embedded images, so no `<image>` and no `data:` URLs.
- Decorations go on plain grass only, clear of the places where villagers stand (`bun scripts/map.ts free <dir>` marks the free spots). Edit scripts start from the map as it is in git: run twice, a script edits its own output.
- Escape all agent text (descriptions, tool names) with `escape()` before it enters the SVG.
- The map redraws on every tool call, so animations restart often: keep them short loops; long cycles (like day/night) never get far.
- Workers pick their sprite from their index in the stored roster; sort a copy for display, never the atom itself.

## Themes

- A theme is an entry in `THEMES` (`places.ts`) plus a function `(rows, now, lang) => [north, south]`, picked in `register.tsx`. `tall` in its entry must match the halves it draws. Its places are named in `words.ts`. The rules for the map hold for every theme.
- The scenery of `city.ts` is built once, at load, and the reef's the first time it is asked for: anything random goes through `dice()` so it stays the same between redraws.

## Pane

- Elements come from `$.ui.resolve(e)`. The terminal surface has no `Svg`: it shows header and list only.
- Colors in the pane use theme keys (`MOODS[mood].ink`); colors in the SVG use hex (`MOODS[mood].hex`).
- If the shape of `AgentRow` changes, bump the atom's `shape` tag in `register.tsx` so stale stored values are declined.

## Releasing

Only when the user asks. Bump the version, move `Unreleased` in `CHANGELOG.md` under it, commit as `release: x.y.z`, wait for GitHub's check, then fast-forward `main`.

Users install from `main` via the marketplace. Bump `version` in `.claude-plugin/plugin.json` for every release so `claude plugin update` picks it up. Keep README in step with what the pane shows.
