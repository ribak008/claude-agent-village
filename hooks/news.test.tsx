import { expect, mock, test } from 'claude-code/testing'

import { city } from './city'
import { reef } from './reef'
import { village } from './village'
import type { AgentRow } from '../types'

const row = (over: Partial<AgentRow>): AgentRow => ({
  id: 'a1',
  type: 'Explore',
  description: 'Find clips',
  status: 'completed',
  toolCount: 1,
  startedAt: 1000,
  endedAt: 5000,
  ...over,
})

const HOP = 'values="0 0;0 -4;0 0"'

for (const [name, draw, party, fumes] of [
  ['village', village, '#b565d9', '#2b2b2b'],
  ['city', city, '<animate attributeName="x" values="154', 'values="1;0;0;0"'],
  ['reef', reef, '<animate attributeName="x" values="154', '#2c1d4d'],
] as const) {
  const south = (over: Partial<AgentRow>, now: number) => draw([row(over)], now)[1]

  test(`the ${name} celebrates an agent that just finished, for a while`, () => {
    expect(south({}, 6000).includes(party)).toBe(true)
    expect(south({}, 6000).includes(HOP)).toBe(true)
    expect(south({}, 13_000)).toBe(draw([row({})])[1])
    expect(south({}, 13_000).includes(party)).toBe(false)
  })

  test(`the ${name} fumes over a failure instead`, () => {
    const svg = south({ status: 'failed' }, 6000)
    expect(svg.includes(fumes)).toBe(true)
    expect(svg.includes(party)).toBe(false)
    expect(south({ status: 'failed' }, 13_000).includes(fumes)).toBe(false)
  })

  test(`the ${name} does not celebrate an agent first seen already over`, () => {
    expect(south({ startedAt: 5000 }, 6000).includes(party)).toBe(false)
  })

  test(`the ${name} does not fume over an agent put back to work`, () => {
    const again = { status: 'running', lastTool: 'Grep' }
    expect(south(again, 6000)).toBe(south(again, 13_000))
  })

  test(`the ${name} stays within the limit while everyone celebrates`, () => {
    const seven = [0, 1, 2, 3, 4, 5, 6]
    const full = [
      ...['Read', 'Edit', 'Grep', 'Bash', 'Skill'].flatMap(lastTool => seven.map(i => row({ id: lastTool + i, status: 'running', lastTool }))),
      ...seven.map(i => row({ id: `w${i}`, status: 'waiting' })),
      ...seven.map(i => row({ id: `c${i}`, status: i % 2 ? 'failed' : 'completed' })),
    ]
    for (const svg of draw(full, 6000)) expect(svg.length < 131072).toBe(true)
  })
}

test('the party ends by itself once no agent is left running', async ($, on) => {
  const clock = mock.clock(on, { now: 1_000_000 })
  mock.store(on)
  on('ui.open', () => ({ value: { isPlaced: true } }) as never)
  on('ui.toast', () => ({ value: undefined }))
  on('command.register', () => ({ value: undefined }) as never)
  on('session.start', (_, e) => ({ cwd: e.cwd }) as never)
  on('tool.call', () => ({ result: {} }))
  let status = 'running'
  on('agent.list', () => ({
    value: [{ id: 'a1', type: 'Explore', description: 'Find it', status, kind: 'local_agent' } as never],
  }))

  await $.session.start({ source: 'startup', cwd: '/x' } as never)
  await $.tool.call({ tool: 'Grep', pattern: 'x', agentId: 'a1' })
  const ui = await $.ui.mount({
    plugin: 'agent-monitor',
    component: 'Pane',
    requestId: 'agent-monitor',
    surface: 'desktop',
    props: {
      title: 'Subagents', isFocused: false, bodyColumns: 60, placement: 'dock',
      scroll: { offset: 0, bodyRows: 20 }, view: {},
    },
  })
  const isParty = async () => `${(await ui.findAll({ type: 'Svg' }))[1]?.props.source}`.includes(HOP)

  await clock.advance(4000)
  expect(await isParty()).toBe(false)
  status = 'completed'
  // It walks to the camp first.
  await clock.advance(2000)
  expect(await isParty()).toBe(false)
  await clock.advance(2000)
  expect(await isParty()).toBe(true)
  await clock.advance(12_000)
  expect(await isParty()).toBe(false)
  await ui.unmount()
})
