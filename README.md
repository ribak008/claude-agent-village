# Claude Agent Village

[![Test](https://github.com/ribak008/claude-agent-village/actions/workflows/test.yml/badge.svg)](https://github.com/ribak008/claude-agent-village/actions/workflows/test.yml)

A Claude Code mod that shows your session's subagents as workers in an animated pixel-art village.

![The village with subagents at work: reading in the library, editing in the workshop, searching in the mine, running commands at the forge, one waiting by the river and three finished at the camp](docs/images/village.png)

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

Above the map, a header counts the subagents in each state with a bar of how many have finished; once any have, a **Clear camp** button takes the finished and failed ones off the map and the list. Below it, a card for each subagent shows its state, place, how long it has run (or took), tool count and last tool, busy ones first, with a **View** button that opens its transcript. When a subagent finishes or fails, a short toast says so. In a terminal the header and list are shown without the map.

## Themes

The village has a second look: **neon**, a rainy cyberpunk city where every subagent is a little Claude pet with its own street gear.

![The neon city with Claude pets at work: reading in the Data Vault, editing in the Fab Lab, searching in the Scan Pit, running commands in the Engine Room, one afloat in the Standby Pool and three plugged in at the Charge Bar](docs/images/neon.png)

```
/agents-monitor theme neon
/agents-monitor theme village
```

The choice is kept for your next sessions. `/agents-monitor theme` alone says which one is on.

| Village | Neon |
| --- | --- |
| Library | Data Vault |
| Workshop | Fab Lab |
| Mine | Scan Pit |
| Forge | Engine Room |
| Crossroads | Crossing |
| River | Standby Pool |
| Camp | Charge Bar |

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

The screenshots above are drawn from sample subagents; `bun scripts/screenshot.ts` regenerates them (needs Playwright with Chromium).

## Credits

Pixel art from [Ninja Adventure](https://pixel-boy.itch.io/ninja-adventure-asset-pack) by pixel-boy, released under CC0. It is stored as vector paths in `hooks/assets.ts`.

The neon city is drawn in code, in `hooks/city.ts`. Its pets are a homage to the Claude Code mascot, which belongs to Anthropic; this is an unofficial project.

## License

The code is released under the [MIT License](LICENSE). The village's pixel art is CC0, see Credits.
