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
}

declare module 'claude-code' {
  interface PluginState {
    'agent-monitor': { agents: Shaped<AgentRow[]>; cleared: string[] }
  }
}
