import { expect, mock, test } from 'claude-code/testing'

import { city } from './city'
import { QUIET_MS, listen } from './quiet'
import { reef } from './reef'
import { village } from './village'
import type { AgentRow } from '../types'

const row = (over: Partial<AgentRow>): AgentRow => ({
  id: 'a1',
  type: 'Explore',
  description: 'Dig',
  status: 'running',
  lastTool: 'Read',
  toolCount: 1,
  startedAt: 1000,
  ...over,
})
const LATE = 1000 + QUIET_MS

test('only a running agent with nothing open and no one to wait for is quiet', () => {
  const since = (rows: AgentRow[], calls = {}, now = LATE) => listen(rows, calls, now)[0]!.quietSince
  expect(since([row({})])).toBe(1000)
  expect(since([row({})], {}, LATE - 1)).toBe(undefined)
  expect(since([row({})], { a1: { open: 1, at: 1000 } })).toBe(undefined)
  expect(since([row({})], { a1: { open: 0, at: 5000 } })).toBe(undefined)
  expect(since([row({ status: 'waiting' })])).toBe(undefined)
  expect(since([row({ status: 'completed' })])).toBe(undefined)
  expect(since([row({ wokenAt: 5000 })])).toBe(undefined)
  expect(since([row({}), row({ id: 'a2', parentId: 'a1' })])).toBe(undefined)
  expect(since([row({}), row({ id: 'a2', parentId: 'a1', status: 'completed' })])).toBe(1000)
})

test('nothing changes in a row that was and stays as it is', () => {
  const [calm, quiet] = [row({ startedAt: LATE }), row({ quietSince: 1000 })]
  expect(listen([calm, quiet], {}, LATE + 500)).toEqual([calm, quiet])
})

test('both maps tag each quiet agent, even one that does not speak', () => {
  for (const draw of [village, city, reef]) {
    const tags = (rows: AgentRow[]) => (draw(rows)[0].match(/href="#quiet"/g) ?? []).length
    expect(tags([row({ quietSince: 1000 }), row({ id: 'a2' })])).toBe(1)
    expect(draw([row({ quietSince: 1000 })])[0].includes('>?</text>')).toBe(true)
    expect(tags([row({})])).toBe(0)
  }
})

test('a card says how long, a long command does not count, and the next tool clears it', async ($, on) => {
  const clock = mock.clock(on, { now: 1_000_000 })
  mock.store(on)
  on('ui.open', () => ({ value: { isPlaced: true } }) as never)
  on('command.register', () => ({ value: undefined }) as never)
  on('session.start', (_, e) => ({ cwd: e.cwd }) as never)
  let finish = () => {}
  on('tool.call', async (_, e) => {
    if (e.tool === 'Bash') await new Promise<void>(done => (finish = done))

    return { result: {} } as never
  })
  on('agent.list', () => ({
    value: [{ id: 'a1', type: 'Explore', description: 'Dig', status: 'running', kind: 'local_agent' } as never],
  }))
  const card = async () => {
    const texts: (string | undefined)[] = []
    for (const surface of ['terminal', 'desktop'] as const) {
      const ui = await $.ui.mount({
        plugin: 'agent-monitor',
        component: 'Pane',
        requestId: 'agent-monitor',
        surface,
        props: {
          title: 'Subagents', isFocused: false, bodyColumns: 60, placement: 'dock',
          scroll: { offset: 0, bodyRows: 20 }, view: {},
        },
      })
      texts.push((await ui.find({ type: 'Text', text: /tool call/ }))?.text?.split(' · ')[1])
      await ui.unmount()
    }
    expect(texts[0]).toBe(texts[1])

    return texts[0]
  }

  await $.session.start({ source: 'startup', cwd: '/x' } as never)
  await $.tool.call({ tool: 'Read', file_path: '/x', agentId: 'a1' })
  await clock.advance(QUIET_MS - 2000)
  expect(await card()).toBe('reading')
  await clock.advance(32_000)
  expect(await card()).toBe('quiet for 3m 30s')

  const running = $.tool.call({ tool: 'Bash', command: 'sleep 999', agentId: 'a1' })
  await clock.advance(2 * QUIET_MS)
  expect(await card()).toBe('running commands')
  finish()
  await running
  await clock.advance(QUIET_MS - 2000)
  expect(await card()).toBe('running commands')
  await clock.advance(4000)
  expect(`${await card()}`.startsWith('quiet for 3m')).toBe(true)
})
