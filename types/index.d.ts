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
  /** Where it was, and the places it turned to since, while on its way. */
  trail?: { from: Zone; stops: { zone: Zone; at: number }[] }
}

/** How the pane looks, chosen with `/agents-monitor theme <name>`. */
export type Theme = 'village' | 'neon'

declare module 'claude-code' {
  interface PluginState {
    'agent-monitor': { agents: Shaped<AgentRow[]>; cleared: string[]; theme: Theme }
  }
}
