import { expect, mock, test } from 'claude-code/testing'

import { record, report } from './stats'
import type { AgentRow } from '../types'

const row = (over: Partial<AgentRow>): AgentRow => ({
  id: 'a1', type: 'Explore', description: 'Dig', status: 'completed', toolCount: 3, startedAt: 1000, endedAt: 61_000, ...over,
})

test('an agent that ends twice keeps the time of both runs, counted once each', () => {
  const once = record({}, [row({})])
  expect(once.a1?.ms).toBe(60_000)
  expect(record(once, [row({})])).toBe(once)
  // Back at work, it is not written down until it ends.
  expect(record(once, [row({ status: 'running', startedAt: 100_000, endedAt: undefined })])).toBe(once)
  const twice = record(once, [row({ startedAt: 100_000, endedAt: 130_000, toolCount: 5 })])
  expect([twice.a1?.ms, twice.a1?.calls]).toEqual([90_000, 5])
})

test('the report adds up those that ended and those at work', () => {
  const past = record({}, [row({}), row({ id: 'a2', type: 'Plan', description: 'Think', status: 'failed', toolCount: 1, endedAt: 11_000 })])
  const live = row({ id: 'a3', type: 'Build', description: 'Make', status: 'running', toolCount: 9, startedAt: 80_000, endedAt: undefined })
  expect(report(past, [live], 100_000, 'en').split('\n')).toEqual([
    '3 subagents in this session · ● 1 working · ✓ 1 done · ✕ 1 failed',
    'Time at work: 1m 30s in all, 30s each on average',
    'Tool calls: 13',
    'Most tool calls: Build · Make (9)',
    'Longest at work: Explore · Dig (1m 0s)',
  ])
  // The list still showing an agent that is written down changes nothing.
  expect(report(past, [row({}), live], 100_000, 'en')).toBe(report(past, [live], 100_000, 'en'))
})

test('with one agent there is nothing to compare, and with none it says so', () => {
  expect(report({}, [row({})], 0, 'es').split('\n')).toEqual([
    '1 subagente en esta sesión · ✓ 1 listo',
    'Tiempo de trabajo: 1m 0s en total, 1m 0s cada uno en promedio',
    'Usos de herramientas: 3',
  ])
  expect(report({}, [], 0, 'en')).toBe('No subagents in this session yet.')
})

test('clearing the camp does not change the sum', async ($, on) => {
  const clock = mock.clock(on, { now: 1_000_000 })
  mock.store(on)
  on('ui.toast', () => ({ value: undefined }))
  on('tool.call', () => ({ result: {} }))
  let status = 'running'
  on('agent.list', () => ({
    value: ['a1', 'a2'].map(id => ({ id, type: 'Explore', description: id, status, kind: 'local_agent' })) as never,
  }))
  const stats = async () => (await $.command.run({ command: 'agents-monitor', args: 'stats' } as never)).text

  await $.tool.call({ tool: 'Read', file_path: '/x', agentId: 'a1' })
  await clock.advance(45_000)
  status = 'completed'
  const before = await stats()
  expect(before?.split('\n').slice(0, 3)).toEqual([
    '2 subagents in this session · ✓ 2 done',
    'Time at work: 1m 30s in all, 45s each on average',
    'Tool calls: 1',
  ])

  const ui = await $.ui.mount({
    plugin: 'agent-monitor',
    component: 'Pane',
    requestId: 'agent-monitor',
    surface: 'terminal',
    props: {
      title: 'Subagents', isFocused: false, bodyColumns: 60, placement: 'dock',
      scroll: { offset: 0, bodyRows: 20 }, view: {},
    },
  })
  await ui.press({ key: 'clear-camp' })
  await ui.unmount()
  await clock.advance(60_000)
  expect(await stats()).toBe(before)
})
