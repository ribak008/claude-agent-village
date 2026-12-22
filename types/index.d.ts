export type Zone = 'library' | 'workshop' | 'mine' | 'campfire' | 'pond' | 'square' | 'forge'

export type AgentRow = {
  id: string
  type: string
  description: string
  status: string
  parentId?: string
  toolCount: number
  lastTool?: string
  /** When the pane first saw the agent, in `$.clock.now()` milliseconds. */
  startedAt?: number
  /** When the pane first saw it finished or failed. */
  endedAt?: number
  /** When it last went from waiting to running. */
  wokenAt?: number
  /** Since when it has done nothing, once that is long enough to tell. */
  quietSince?: number
  /** Where it was, and the places it turned to since, while on its way. */
  trail?: { from: Zone; stops: { zone: Zone; at: number }[] }
}

/** By agent: how many tool calls are open, and when one last began or ended. */
export type Calls = Record<string, { open: number; at: number }>

/** Every agent of the session that ended, by id; `ms` is the time of all its runs. */
export type Past = Record<
  string,
  { type: string; description: string; status: string; calls: number; ms: number; endedAt?: number }
>

/** How the pane looks, chosen with `/agents-monitor theme <name>`. */
export type Theme = 'village' | 'neon' | 'reef'

/** What the pane speaks, chosen with `/agents-monitor lang <name>`. */
export type Lang = 'en' | 'es'

declare module 'claude-code' {
  interface PluginState {
    'agent-monitor': { agents: Shaped<AgentRow[]>; cleared: string[]; calls: Calls; past: Past; theme: Theme; lang: Lang; version: string }
  }
}
