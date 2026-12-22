import { expect, mock, test } from 'claude-code/testing'

import { city } from './city'
import { families } from './family'
import { reef } from './reef'
import { village } from './village'
import type { AgentRow } from '../types'

const row = (id: string, parentId?: string): AgentRow => ({
  id,
  parentId,
  type: 'Explore',
  description: id,
  status: 'running',
  lastTool: 'Read',
  toolCount: 1,
})

test('a family shares a color, and each has its own', () => {
  const rows = [row('a'), row('a1', 'a'), row('b'), row('b1', 'b'), row('a2', 'a'), row('alone')]
  const kin = families(rows)
  expect(rows.map(one => kin.get(one))).toEqual([
    { leads: 0, isIn: undefined },
    { leads: undefined, isIn: 0 },
    { leads: 1, isIn: undefined },
    { leads: undefined, isIn: 1 },
    { leads: undefined, isIn: 0 },
    undefined,
  ])
})

test('one sent by another can lead a team of its own', () => {
  const middle = row('b', 'a')
  expect(families([row('a'), middle, row('c', 'b')]).get(middle)).toEqual({ leads: 1, isIn: 0 })
})

test('a child keeps its mark when its parent is gone', () => {
  const child = row('a1', 'cleared')
  expect(families([child]).get(child)).toEqual({ leads: undefined, isIn: 0 })
})

for (const [name, draw] of [['village', village], ['city', city], ['reef', reef]] as const)
  test(`the ${name} marks only those with family`, () => {
    const count = (rows: AgentRow[], mark: string) => (draw(rows)[0].match(new RegExp(`href="#${mark}`, 'g')) ?? []).length
    const family = [row('a'), row('a1', 'a'), row('a2', 'a'), row('alone')]
    expect(count(family, 'crown0')).toBe(1)
    expect(count(family, 'flag0')).toBe(2)
    expect(count(family, 'flag1')).toBe(0)
    expect(/crown|flag/.test(draw([row('x'), row('y')]).join(''))).toBe(false)
  })

test('cards carry the mark of the map, in words too', async ($, on) => {
  mock.clock(on)
  mock.store(on)
  on('ui.open', () => ({ value: { isPlaced: true } }) as never)
  on('agent.list', () => ({
    value: [
      { id: 'a', type: 'Plan', description: 'Lead', status: 'running', kind: 'local_agent' },
      { id: 'a1', type: 'Explore', description: 'Help', status: 'running', kind: 'local_agent', parentId: 'a' },
    ] as never,
  }))
  for (const theme of ['village', 'neon', 'reef']) {
    await $.command.run({ command: 'agents-monitor', args: `theme ${theme}` } as never)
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
    const alts = (await ui.findAll({ type: 'Svg' })).map(one => `${one.props.alt}`).filter(alt => alt.includes('team'))
    expect(alts.sort()).toEqual(['in the pink team', 'leads the pink team'])
    await ui.unmount()
  }
})
