# Claude Agent Village

[![Test](https://github.com/ribak008/claude-agent-village/actions/workflows/test.yml/badge.svg)](https://github.com/ribak008/claude-agent-village/actions/workflows/test.yml)

A Claude Code mod that shows your session's subagents as workers in an animated pixel-art village.

![The village with subagents at work: reading in the library, editing in the workshop, searching in the mine, one waiting by the river and three finished at the camp](docs/images/village.png)

## What you see

Each subagent is a character. Where it stands tells you what it is doing:

| Place | The subagent is |
| --- | --- |
| Library | reading or browsing the web |
| Workshop | editing or writing files |
| Mine | searching |
| Crossroads | using any other tool |
| River | waiting or idle |
| Camp | finished |

A speech bubble over each busy worker names the tool it is using, the ring at its feet shows its state (green working, amber waiting, grey done, red failed), each sign counts who is there, and busy places come alive with smoke, sparks, flying pages or dust.

Above the map, a header counts the subagents in each state with a bar of how many have finished; once any have, a **Clear camp** button takes the finished and failed ones off the map and the list. Below it, a card for each subagent shows its state, place, how long it has run (or took), tool count and last tool, busy ones first, with a **View** button that opens its transcript. When a subagent finishes or fails, a short toast says so. In a terminal the header and list are shown without the map.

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

The screenshot above is drawn from sample subagents; `bun scripts/screenshot.ts` regenerates it (needs Playwright with Chromium).

## Credits

Pixel art from [Ninja Adventure](https://pixel-boy.itch.io/ninja-adventure-asset-pack) by pixel-boy, released under CC0. It is stored as vector paths in `hooks/assets.ts`.

## License

The code is released under the [MIT License](LICENSE). The pixel art is CC0, see Credits.
