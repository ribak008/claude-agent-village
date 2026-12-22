import { expect, mock, test } from 'claude-code/testing'

import { city, portrait } from './city'
import { diver, reef } from './reef'
import type { AgentRow } from '../types'

const row = (over: Partial<AgentRow>): AgentRow => ({
  id: 'a1',
  type: 'Explore',
  description: 'Find clips',
  status: 'running',
  toolCount: 1,
  ...over,
})

const PANE = {
  plugin: 'agent-monitor',
  component: 'Pane',
  requestId: 'agent-monitor',
  surface: 'desktop',
  props: {
    title: 'Subagents',
    isFocused: false,
    bodyColumns: 60,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 20 },
    view: {},
  },
} as const

for (const [name, draw] of [
  ['city', city],
  ['reef', reef],
] as const)
  test(`each half of the ${name} stays within the limit with every place full`, () => {
    const kinds = [
      ...['Read', 'Edit', 'Grep', 'Bash', 'Skill'].map(lastTool => ({ lastTool })),
      ...['waiting', 'completed'].map(status => ({ status })),
    ]
    const full = kinds.flatMap((kind, k) => [0, 1, 2, 3, 4, 5, 6].map(i => row({ id: `${k}-${i}`, ...kind })))
    for (const svg of draw(full)) expect(svg.length < 131072).toBe(true)
    expect(
      (
        draw(full)
          .join('')
          .match(/<title>/g) ?? []
      ).length,
    ).toBe(49)
  })

for (const [name, draw] of [
  ['city', city],
  ['reef', reef],
] as const)
  test(`the ${name} is pure vector and escapes what agents say`, () => {
    const svg = draw([row({ description: '<a>&"', lastTool: '<b>' })]).join('')
    expect(/<image|data:|<a>|<b>/.test(svg)).toBe(false)
    expect(svg.includes('&lt;a&gt;&amp;')).toBe(true)
  })

for (const [name, draw] of [
  ['city', city],
  ['reef', reef],
] as const)
  test(`the ${name} looks the same on every redraw`, () => {
    expect(draw([row({})])).toEqual(draw([row({})]))
  })

for (const [name, portrait_] of [
  ['pets', portrait],
  ['divers', diver],
] as const)
  test(`${name} differ from each other, and by state`, () => {
    const looks = Array.from({ length: 36 }, (_, i) => portrait_(row({}), i))
    expect(new Set(looks).size).toBe(36)
    const moods = ['running', 'waiting', 'completed', 'failed'].map(status => portrait_(row({ status }), 0))
    expect(new Set(moods).size).toBe(4)
  })

test('the theme command changes the pane, and the choice is kept', async ($, on) => {
  mock.clock(on)
  const kept: unknown[] = []
  on('store.set', (_, e) => (kept.push(e.value), { value: { isSet: true } }) as never)
  on('ui.open', () => ({ value: { isPlaced: true } }) as never)
  on('agent.list', () => ({
    value: [{ id: 'a1', type: 'Explore', description: 'Find it', status: 'running', kind: 'local_agent' } as never],
  }))
  const look = async () => {
    const ui = await $.ui.mount(PANE)
    const place = (await ui.find({ type: 'Text', text: /tool call/ }))?.text?.split(' · ')[0]
    const drawings = (await ui.findAll({ type: 'Svg' })).length
    await ui.unmount()

    return [place, drawings]
  }
  const say = async (args: string) => (await $.command.run({ command: 'agents-monitor', args } as never)).text

  expect(await say('')).toBe('Subagents pane opened.')
  expect(await look()).toEqual(['🧭 Crossroads', 2])
  expect(await say('theme neon')).toBe('Theme set to neon.')
  // The two halves of the map, and the pet on the card.
  expect(await look()).toEqual(['🚦 Crossing', 3])
  expect(kept).toEqual(['neon'])
  const ui = await $.ui.mount(PANE)
  const maps = (await ui.findAll({ type: 'Svg' })).slice(0, 2)
  // Each half is given the shape it is drawn in.
  for (const { props } of maps) {
    const [, , w, h] = /viewBox="([^"]*)"/.exec(`${props.source}`)![1]!.split(' ').map(Number)
    expect(Math.abs(Number(props.height) / Number(props.width) - h! / w!) < 0.01).toBe(true)
  }
  await ui.unmount()
  expect(await say('theme pirate')).toBe('No theme called "pirate". Available: village, neon, reef.')
  expect(await say('theme')).toBe('Theme: neon. Available: village, neon, reef.')
  expect(await say('theme village')).toBe('Theme set to village.')
  expect(await look()).toEqual(['🧭 Crossroads', 2])
})

test('a new session starts with the theme kept from the last one', async ($, on) => {
  mock.clock(on)
  mock.store(on, { theme: 'neon' })
  on('ui.open', () => ({ value: { isPlaced: true } }) as never)
  on('command.register', () => ({ value: undefined }) as never)
  on('session.start', (_, e) => ({ cwd: e.cwd }) as never)
  on('agent.list', () => ({ value: [] }))

  await $.session.start({ source: 'startup', cwd: '/x' } as never)
  const ui = await $.ui.mount(PANE)
  expect(await ui.find({ type: 'Text', text: /The city is quiet/ })).toBeTruthy()
  await ui.unmount()
})
