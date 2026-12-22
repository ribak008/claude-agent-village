import { expect, mock, test } from 'claude-code/testing'

import { village, zoneOf } from './village'
import type { AgentRow } from '../types'

const row = (over: Partial<AgentRow>): AgentRow => ({
  id: 'a1',
  type: 'Explore',
  description: 'Find clips',
  status: 'running',
  toolCount: 1,
  ...over,
})

test('the place says what the agent is doing', () => {
  expect(zoneOf(row({ lastTool: 'Read' }))).toBe('library')
  expect(zoneOf(row({ lastTool: 'Edit' }))).toBe('workshop')
  expect(zoneOf(row({ lastTool: 'Grep' }))).toBe('mine')
  expect(zoneOf(row({ lastTool: 'Bash' }))).toBe('forge')
  expect(zoneOf(row({ lastTool: 'Skill' }))).toBe('square')
  expect(zoneOf(row({}))).toBe('square')
  expect(zoneOf(row({ status: 'waiting', lastTool: 'Read' }))).toBe('pond')
  expect(zoneOf(row({ status: 'completed', lastTool: 'Read' }))).toBe('campfire')
})

test('task text cannot inject markup into the drawing', () => {
  const svg = village([row({ description: '<a>&"' })]).join('')
  expect(svg.includes('<a>')).toBe(false)
  expect(svg.includes('&lt;a&gt;&amp;')).toBe(true)
})

test('a crowded place counts who does not fit, and stays within the limit', () => {
  const many = Array.from({ length: 50 }, (_, i) => row({ id: `a${i}`, lastTool: 'Read' }))
  const parts = village(many)
  expect(parts.join('').includes('+43')).toBe(true)
  expect(parts.every(svg => svg.length < 131072)).toBe(true)
})

test('the desktop pane draws the village, the terminal does not', async ($, on) => {
  mock.clock(on)
  on('agent.list', () => ({ value: [] }))
  const pane = {
    plugin: 'agent-monitor',
    component: 'Pane',
    requestId: 'agent-monitor',
    props: {
      title: 'Subagents', isFocused: false, bodyColumns: 60, placement: 'dock',
      scroll: { offset: 0, bodyRows: 20 }, view: {},
    },
  } as const

  const desktop = await $.ui.mount({ ...pane, surface: 'desktop' })
  expect((await desktop.findAll({ type: 'Svg' })).length).toBe(2)
  await desktop.unmount()

  const terminal = await $.ui.mount({ ...pane, surface: 'terminal' })
  expect((await terminal.findAll({ type: 'Svg' })).length).toBe(0)
  await terminal.unmount()
})

test('the village fills the width of the pane', async ($, on) => {
  mock.clock(on)
  on('agent.list', () => ({ value: [] }))

  for (const [bodyColumns, width] of [[80, 640], [60, 480], [200, 640]] as const) {
    const ui = await $.ui.mount({
      plugin: 'agent-monitor',
      component: 'Pane',
      requestId: 'agent-monitor',
      surface: 'desktop',
      props: {
        title: 'Subagents', isFocused: false, bodyColumns, placement: 'dock',
        scroll: { offset: 0, bodyRows: 20 }, view: {},
      },
    })
    const [map] = await ui.findAll({ type: 'Svg' })
    expect(map?.props.width).toBe(width)
    expect(map?.props.height).toBe((width * 7) / 10)
    await ui.unmount()
  }
})

test('a crowd stands in two rows, and only the newest speaks', () => {
  const crowd = Array.from({ length: 7 }, (_, i) => row({ id: `a${i}`, lastTool: 'Read' }))
  const [north] = village(crowd)
  expect((north.match(/<title>/g) ?? []).length).toBe(7)
  expect(north.includes('more here')).toBe(false)
  expect((north.match(/>Read<\/text>/g) ?? []).length).toBe(1)
})

test('the village is pure vector, since a pane strips embedded images', () => {
  const svg = village([]).join('')
  expect(svg.includes('<image')).toBe(false)
  expect(svg.includes('data:')).toBe(false)
  expect(svg.includes('<animateTransform')).toBe(true)
})

test('each half stays within the limit with every place full', () => {
  const tools = ['Read', 'Edit', 'Grep', 'Bash', 'Skill']
  const seven = [0, 1, 2, 3, 4, 5, 6]
  const full = [
    ...tools.flatMap(lastTool => seven.map(i => row({ id: lastTool + i, lastTool }))),
    ...['waiting', 'completed'].flatMap(status => seven.map(i => row({ id: status + i, status }))),
  ]
  for (const svg of village(full)) expect(svg.length < 131072).toBe(true)
})

test('the townsfolk stroll, unless a great crowd needs the room', () => {
  const hasFolk = (rows: AgentRow[], now = 0) => village(rows, now)[0].includes('#f0-left-0')
  const kinds = [...['Read', 'Edit', 'Grep', 'Bash', 'Skill'].map(lastTool => ({ lastTool })), { status: 'waiting' }]
  const crowd = kinds.flatMap((kind, k) => [0, 1, 2, 3, 4, 5, 6].map(i => row({ id: `${k}-${i}`, ...kind })))
  expect(hasFolk([])).toBe(true)
  expect(hasFolk(crowd)).toBe(true)
  // Everyone from the south goes north, and the other way around.
  const onTheMove = crowd.map((one, i) => {
    const zone = zoneOf(one)
    const from = zone === 'mine' || zone === 'forge' ? 'library' : 'campfire'

    return { ...one, parentId: `${(i + 9) % 42 % 6}-0`, trail: { from, stops: [{ zone, at: 1000 }] } } as AgentRow
  })
  expect(hasFolk(onTheMove, 1010)).toBe(false)
})

test('a busy worker says its tool, and the sign counts who is there', () => {
  const [north] = village([row({ lastTool: 'Edit' }), row({ id: 'a2', lastTool: 'Edit' })])
  expect(north.includes('>Edit</text>')).toBe(true)
  expect(/>Workshop<\/text>.*?>2<\/text>/.test(north)).toBe(true)
})

test('only a place with someone at work shows its smoke', () => {
  const smoke = 'fill="#e6e6e6"'
  expect(village([row({ lastTool: 'Edit' })])[0].includes(smoke)).toBe(true)
  expect(village([row({ lastTool: 'Read' })])[0].includes(smoke)).toBe(false)
})

test('a tool name cannot inject markup into its bubble', () => {
  const svg = village([row({ lastTool: '<b>' })]).join('')
  expect(svg.includes('<b>')).toBe(false)
})
