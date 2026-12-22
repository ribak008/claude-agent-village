import { expect, mock, test } from 'claude-code/testing'

import { city } from './city'
import type { Point } from './draw'
import { reef } from './reef'
import { village } from './village'
import { WALK_MS, follow, walkOf, type Streets } from './walk'
import type { AgentRow } from '../types'

const row = (over: Partial<AgentRow>): AgentRow => ({
  id: 'a1',
  type: 'Explore',
  description: 'Find clips',
  status: 'running',
  toolCount: 1,
  ...over,
})

const spots: Streets['spots'] = {
  library: [50, 100], workshop: [190, 100], square: [120, 140], pond: [50, 200], mine: [50, 300], campfire: [190, 290], forge: [230, 380],
}
const lanes: Streets['lanes'] = { library: 120, workshop: 120, square: 140, pond: 200, mine: 300, campfire: 290, forge: 380 }
const streets: Streets = { trunk: 120, spots, lanes }

const START = 10_000
const go = (from: AgentRow, over: Partial<AgentRow>, now: number) => follow(from, { ...from, ...over }, now)
const at = (one: AgentRow, now: number): Point | undefined => {
  const zone = one.trail!.stops.at(-1)!.zone

  return walkOf(one, now, streets, spots[one.trail!.from], spots[zone])?.path[0]
}
const apart = (a: Point, b: Point) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1])

test('only a change of place leaves a trail', () => {
  const reader = row({ lastTool: 'Read' })
  expect(go(reader, { lastTool: 'WebFetch' }, START).trail).toBe(undefined)
  expect(go(reader, { lastTool: 'Edit' }, START).trail).toEqual({ from: 'library', stops: [{ zone: 'workshop', at: START }] })
  expect(follow(undefined, reader, START).trail).toBe(undefined)
})

test('a walk goes on from where it is, however often it is drawn', () => {
  const one = go(row({ lastTool: 'Read' }), { lastTool: 'Edit' }, START)
  expect(at(one, START)).toEqual([50, 100])
  // 20 down to the lane, 140 across, 20 up: half way is on the avenue.
  expect(at(one, START + WALK_MS / 2)).toEqual([120, 120])
  expect(at(one, START + WALK_MS)).toBe(undefined)
  for (let t = 0; t < WALK_MS - 20; t += 20)
    expect(apart(at(one, START + t)!, at(one, START + t + 20)!) < 5).toBe(true)
})

test('turning on the way, at any point and more than once, never jumps', () => {
  const tools = ['Read', 'Edit', 'Grep', 'Bash', 'Skill']
  for (const a of tools)
    for (const b of tools)
      for (const c of tools)
        for (const turn of [100, 700, 1200, 1700]) {
          if (a === b || b === c) continue
          const one = go(row({ lastTool: a }), { lastTool: b }, START)
          const two = go(one, { lastTool: c }, START + turn)
          expect(apart(at(one, START + turn)!, at(two, START + turn)!) < 0.01).toBe(true)
          const three = go(two, { status: 'completed' }, START + turn + 500)
          expect(apart(at(two, START + turn + 500)!, at(three, START + turn + 500)!) < 0.01).toBe(true)
        }
})

test('a walk that is over is forgotten by the next one', () => {
  const one = go(row({ lastTool: 'Read' }), { lastTool: 'Edit' }, START)
  const two = go(one, { lastTool: 'Grep' }, START + WALK_MS)
  expect(two.trail).toEqual({ from: 'workshop', stops: [{ zone: 'mine', at: START + WALK_MS }] })
})

test('the city draws a walker in the halves it crosses, and seats it at the end', () => {
  const walkers = (one: AgentRow, now: number) => city([one], now).map(svg => (svg.match(/-walk"\/><animateTransform/g) ?? []).length)
  const north = go(row({ lastTool: 'Read' }), { lastTool: 'Edit' }, START)
  const south = go(row({ lastTool: 'Read' }), { lastTool: 'Grep' }, START)
  expect(walkers(north, START + 100)).toEqual([1, 0])
  expect(walkers(south, START + 100)).toEqual([1, 1])
  expect(walkers(south, START + WALK_MS)).toEqual([0, 0])
  // Arriving needs no redraw: the seated pet waits for its moment.
  expect(city([south], START + 800)[1].includes('to="inline" begin="1s"')).toBe(true)
  expect(city([south], START + WALK_MS)).toEqual(city([row({ lastTool: 'Grep' })]))
})

test('the village draws a walker in the halves it crosses, and leaves it in its seat', () => {
  const walkers = (one: AgentRow, now: number) => village([one], now).map(svg => (svg.match(/<g transform="translate/g) ?? []).length)
  const north = go(row({ lastTool: 'Read' }), { lastTool: 'Edit' }, START)
  const south = go(row({ lastTool: 'Read' }), { lastTool: 'Grep' }, START)
  expect(walkers(north, START + 100)).toEqual([1, 0])
  expect(walkers(south, START + 100)).toEqual([1, 1])
  expect(/values="[^"]*;0 0" keyTimes="[^"]*;1" dur="1s" fill="freeze"/.test(village([south], START + 800)[1])).toBe(true)
  expect(village([south], START + WALK_MS)).toEqual(village([row({ lastTool: 'Grep' })]))
})

test('the one already in a place speaks for it while another arrives', () => {
  const here = row({ id: 'a1', description: 'Settled', lastTool: 'Edit' })
  const coming = go(row({ id: 'a2', description: 'Coming', lastTool: 'Read' }), { lastTool: 'Write' }, START)
  for (const draw of [city, reef, village]) {
    expect(draw([here, coming], START + 100)[0].includes('>Settled</text>')).toBe(true)
    expect(draw([here, coming], START + WALK_MS)[0].includes('>Coming</text>')).toBe(true)
  }
})

test('each half stays within the limit in bytes, with everyone walking and long names', () => {
  const kinds: Partial<AgentRow>[] = [
    ...['Read', 'Edit', 'Grep', 'Bash', 'Skill'].map(lastTool => ({ lastTool })),
    { status: 'waiting' },
    { status: 'completed' },
  ]
  // Seven for every place, all of them coming from each of the other places.
  for (const shift of [0, 1, 2, 3, 4, 5, 6]) {
    const all = kinds.flatMap((kind, k) =>
      [0, 1, 2, 3, 4, 5, 6].map(i =>
        go(row({ id: `${k}-${i}`, description: '日本'.repeat(200), quietSince: 1, parentId: `${i}-${k % 7}`, ...kinds[(k + shift) % 7] }), { status: 'running', ...kind }, START),
      ),
    )
    for (const draw of [city, reef, village])
      for (const now of [START + 10, START + WALK_MS])
        for (const svg of draw(all, now)) expect(new TextEncoder().encode(svg).length < 131072).toBe(true)
  }
})

test('the pane walks a subagent to its next place', async ($, on) => {
  const clock = mock.clock(on, { now: 1_000_000 })
  mock.store(on)
  on('ui.open', () => ({ value: { isPlaced: true } }) as never)
  on('tool.call', () => ({ result: {} }))
  on('agent.list', () => ({
    value: [{ id: 'a1', type: 'Explore', description: 'Find it', status: 'running', kind: 'local_agent' } as never],
  }))
  await $.command.run({ command: 'agents-monitor', args: 'theme neon' } as never)
  await $.tool.call({ tool: 'Read', file_path: '/x', agentId: 'a1' })
  await clock.advance(5000)
  await $.tool.call({ tool: 'Grep', pattern: 'x', agentId: 'a1' })
  await clock.advance(500)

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
  const [north] = await ui.findAll({ type: 'Svg' })
  expect(`${north?.props.source}`.includes('dur="1.3s" fill="freeze"')).toBe(true)
  await ui.unmount()
})
