import { atom, read, update } from 'claude-code'
import type { AgentInfo, EngineInterface, Register } from 'claude-code'

import type { AgentRow } from '../types'
import { village } from './village'

const PANE = 'agent-monitor'
const agents = atom({ plugin: 'agent-monitor', key: 'agents' } as const, [], {
  shape: 'agents-1',
})

// Merges the engine's roster into what was seen, so an agent the roster drops
// stays on the pane, marked as completed.
function merge(seen: readonly AgentRow[], roster: readonly AgentInfo[]) {
  const listed = new Set(roster.map(one => one.id))
  const next = new Map(
    seen.map(row => {
      const isLive = !['completed', 'failed', 'killed'].includes(row.status)

      return [row.id, isLive && !listed.has(row.id) ? { ...row, status: 'completed' } : row]
    }),
  )

  for (const { id, type, description, status, parentId } of roster) {
    const old = next.get(id)
    next.set(id, { toolCount: 0, ...old, id, type, description, status, parentId })
  }

  return [...next.values()].slice(-50)
}

async function refresh($: EngineInterface) {
  const roster = await $.agent.list()
  const seen = await read($, agents)
  // Skips the write, and its redraw, when nothing changed. The merge runs
  // again inside the updater so a concurrent count is not overwritten.
  if (JSON.stringify(merge(seen, roster)) !== JSON.stringify(seen)) {
    await update($, agents, rows => merge(rows, roster))
  }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'agents-monitor',
      description: 'Show the subagents of this session in a pane',
    })
    void $.ui.open({ id: PANE, title: 'Subagents' })
    // Catches status changes no event reports, such as a killed agent.
    $.clock.every(2000, () => void refresh($))

    return next(e)
  })

  on('command.run', { command: 'agents-monitor' }, async $ => {
    await refresh($)
    await $.ui.open({ id: PANE, title: 'Subagents' })

    return { text: 'Subagents pane opened.' }
  })

  on('agent.spawn', async ($, e, next) => {
    const spawned = await next(e)
    await refresh($)

    return spawned
  })

  on('tool.call', async ($, e, next) => {
    const { agentId, tool } = e
    if (agentId !== undefined) {
      // Only an agent started before the mod loaded has no row yet.
      const rows = await read($, agents)
      if (!rows.some(row => row.id === agentId)) await refresh($)
      await update($, agents, rows =>
        rows.map(row =>
          row.id === agentId
            ? { ...row, toolCount: row.toolCount + 1, lastTool: tool }
            : row,
        ),
      )
    }

    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    const result = await next(e)
    if (e.agentId !== undefined) await refresh($)

    return result
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text, Button } = $.ui.resolve(e)
    const rows = await read($, agents)
    // The terminal has no Svg element; it keeps the list alone.
    let map = null
    if (e.surface !== 'terminal') {
      const { Svg } = $.ui.resolve(e)
      // Without an explicit size the frame stays small. A column is about
      // 8 CSS pixels, and each half of the map is 320 by 224.
      const width = Math.min(640, Math.max(320, e.props.bodyColumns * 8))
      const height = (width * 7) / 10
      map = (
        <Box flexDirection="column">
          {village(rows).map((source, i) => (
            <Svg
              source={source}
              width={width}
              height={height}
              alt={`${i === 0 ? 'North' : 'South'} half of the village of ${rows.length} subagents`}
              isInteractive
            />
          ))}
        </Box>
      )
    }

    return (
      <Box flexDirection="column" gap={1}>
        {map}
        {rows.length === 0 && <Text dimColor>No subagents yet.</Text>}
        {rows.map(row => (
          <Box flexDirection="column" paddingLeft={row.parentId ? 2 : 0}>
            <Text bold={row.status === 'running'}>
              {row.status} · {row.type} · {row.description}
            </Text>
            <Box flexDirection="row" gap={2}>
              <Text dimColor>
                {row.toolCount} tool calls{row.lastTool ? ` · last: ${row.lastTool}` : ''}
              </Text>
              <Button key={`view-${row.id}`} onPress={() => $.ui.view({ agentId: row.id })}>
                View
              </Button>
            </Box>
          </Box>
        ))}
      </Box>
    )
  })
}
