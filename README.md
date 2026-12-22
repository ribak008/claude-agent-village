# Claude Agent Village

[![Test](https://github.com/ribak008/claude-agent-village/actions/workflows/test.yml/badge.svg)](https://github.com/ribak008/claude-agent-village/actions/workflows/test.yml)

A Claude Code mod that shows your session's subagents as workers in an animated pixel-art village.

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/village.png">
  <img src="docs/images/village.gif" width="640" alt="The village with subagents at work: they walk between the library, the workshop, the mine and the forge, one waits in the river, and the camp celebrates those who finish">
</picture>

## What you see

Each subagent is a character. Where it stands tells you what it is doing:

| Place | The subagent is |
| --- | --- |
| Library | reading or browsing the web |
| Workshop | editing or writing files |
| Mine | searching |
| Forge | running commands |
| Crossroads | using any other tool |
| River | waiting or idle |
| Camp | finished |

When a subagent moves on to another kind of work, it walks there. A speech bubble over each busy worker names the tool it is using, the ring at its feet shows its state (green working, amber waiting, grey done, red failed), each sign counts who is there, and busy places come alive with smoke, sparks, flying pages or dust. When a subagent finishes, the camp celebrates for a few seconds; if it failed, it lets off smoke.

A subagent that sent others wears a crown, and each one it sent carries a pennant of the same color; their cards show the mark too.

A subagent that has used no tool for three minutes gets a `?` tag, and its card says how long it has been quiet. It may just be thinking: a long command, or waiting for a subagent it sent, does not count.

Above the map, a header counts the subagents in each state with a bar of how many have finished; once any have, a **Clear camp** button takes the finished and failed ones off the map and the list. Below it, a card for each subagent shows its state, place, how long it has run (or took), tool count and last tool, busy ones first, with a **View** button that opens its transcript. When a subagent finishes or fails, a short toast says so. At the foot, in small, is the version that is running. In a terminal the header and list are shown without the map.

## Session summary

```
/agents-monitor stats
```

It tells how many subagents the session has had and how they ended, how long they worked in all and on average, how many tools they used, and which one used the most and took the longest. Subagents cleared from the camp still count.

## Themes

The village has two more looks. One is **neon**, a rainy cyberpunk city where every subagent is a little Claude pet with its own street gear.

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/neon.png">
  <img src="docs/images/neon.gif" width="480" alt="The neon city with Claude pets at work: they walk between the Data Vault, the Fab Lab, the Scan Pit and the Engine Room, one floats in the Standby Pool, and fireworks go off at the Charge Bar">
</picture>

```
/agents-monitor theme neon
/agents-monitor theme village
```

The third look is **reef**: the same places under the sea, from the sunny surface down to the vents. The pets wear diving gear and swim from place to place, and those who wait float in a bubble.

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/reef.png">
  <img src="docs/images/reef.gif" width="480" alt="The reef with Claude pets in diving gear: they swim between the Shipwreck, the Shipyard, the Treasure Dig and the Vents, one floats in a bubble at the Jelly Lounge, and the Pearl Grotto celebrates those who finish">
</picture>

```
/agents-monitor theme reef
```

The choice is kept for your next sessions. `/agents-monitor theme` alone says which one is on.

| Village | Neon | Reef |
| --- | --- | --- |
| Library | Data Vault | Shipwreck |
| Workshop | Fab Lab | Shipyard |
| Mine | Scan Pit | Treasure Dig |
| Forge | Engine Room | Vents |
| Crossroads | Crossing | Plaza |
| River | Standby Pool | Jelly Lounge |
| Camp | Charge Bar | Pearl Grotto |

## Languages

The pane speaks English, or Spanish:

```
/agents-monitor lang es
/agents-monitor lang en
```

The choice is kept for your next sessions, like the theme.

## Install

In a Claude Code terminal session:

```
/plugin install agent-monitor --marketplace ribak008/claude-agent-village
```

Answer `y` to add the marketplace, then pick a scope.

Or from your shell:

```
claude plugin marketplace add ribak008/claude-agent-village
claude plugin install agent-monitor@claude-agent-village
```

### Let Claude install it

Paste this into Claude Code:

> Install the mod from https://github.com/ribak008/claude-agent-village. Run `claude plugin marketplace add ribak008/claude-agent-village` and then `claude plugin install agent-monitor@claude-agent-village`.

A mod runs code inside Claude Code, so read `hooks/` before installing.

## Use

Start a new session. The pane opens on its own; `/agents-monitor` reopens it. Ask Claude to launch some subagents to watch the village fill up.

Built with mods support in Claude Code 2.1.353, and checked in the desktop app.

## Develop

```
claude plugin validate .
claude plugin test .
```

GitHub runs both on every push and pull request (`.github/workflows/test.yml`), with the latest Claude Code and no credentials.

The animations above are filmed from a made-up session; `bun scripts/film.ts` films them again, or only the themes you name (needs ffmpeg, and Playwright with Chromium). `bun scripts/screenshot.ts` redraws the still versions, shown to those who prefer reduced motion.

## Credits

Pixel art from [Ninja Adventure](https://pixel-boy.itch.io/ninja-adventure-asset-pack) by pixel-boy, released under CC0. It is stored as vector paths in `hooks/assets.ts`.

The neon city and the reef are drawn in code, in `hooks/city.ts` and `hooks/reef-art.ts`. Their pets are a homage to the Claude Code mascot, which belongs to Anthropic; this is an unofficial project.

## License

The code is released under the [MIT License](LICENSE). The village's pixel art is CC0, see Credits.
