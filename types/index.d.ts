export type AgentRow = {
  id: string
  type: string
  description: string
  status: string
  parentId?: string
  toolCount: number
  lastTool?: string
}

declare module 'claude-code' {
  interface PluginState {
    'agent-monitor': { agents: Shaped<AgentRow[]> }
  }
}
