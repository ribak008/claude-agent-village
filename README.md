# Claude Agent Village

A Claude Code mod that shows your session's subagents as workers in an animated pixel-art village.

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

Below the map, a list shows each subagent's status, tool count and last tool, with a **View** button that opens its transcript. In a terminal only the list is shown.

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

## Credits

Pixel art from [Ninja Adventure](https://pixel-boy.itch.io/ninja-adventure-asset-pack) by pixel-boy, released under CC0. It is stored as vector paths in `hooks/assets.ts`.

## License

The code is released under the [MIT License](LICENSE). The pixel art is CC0, see Credits.
