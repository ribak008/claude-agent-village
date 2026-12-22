import { expect, mock, test } from 'claude-code/testing'

const PANE = {
  plugin: 'agent-monitor',
  component: 'Pane',
  requestId: 'agent-monitor',
  props: {
    title: 'Subagents',
    isFocused: false,
    bodyColumns: 60,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 20 },
    view: {},
  },
} as const

test('the pane follows a subagent from running to completed', async ($, on) => {
  mock.clock(on)
  let status: 'running' | 'completed' = 'running'
  on('agent.list', () => ({
    value: [
      { id: 'a1', type: 'Explore', description: 'Find config files', status, kind: 'local_agent' } as never,
    ],
  }))
  on('tool.call', () => ({ result: {} }))
  on('turn.complete', (_, e) => ({ text: e.answer }))

  await $.tool.call({ tool: 'Grep', pattern: 'ant', agentId: 'a1' })

  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    expect((await ui.find({ type: 'Text', text: /Find config files/ }))?.text).toBe(
      '● Explore · Find config files',
    )
    expect((await ui.find({ type: 'Text', text: /Grep/ }))?.text).toBe('⛏ Mine · searching · 0s · 1 tool call · last: Grep')
    await ui.unmount()
  }

  status = 'completed'
  await $.turn.complete({ agentId: 'a1', turnId: 't1', answer: 'done', reason: 'answer', durationMs: 1, isAborted: false })

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect((await ui.find({ type: 'Text', text: /Find config files/ }))?.text).toBe(
    '✓ Explore · Find config files',
  )
  expect((await ui.find({ type: 'Text', text: /Camp/ }))?.text).toBe('🔥 Camp · done · 0s · 1 tool call · last: Grep')
  await ui.unmount()
})

test('the pane says when there are no subagents', async ($, on) => {
  mock.clock(on)
  on('agent.list', () => ({ value: [] }))

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect((await ui.find({ type: 'Text' }))?.text).toBe('No subagents yet.')
  await ui.unmount()
})

test('parallel subagents keep every tool call', async ($, on) => {
  mock.clock(on)
  const roster = ['a1', 'a2'].map(id => ({
    id, type: 'Explore', description: id, status: 'running', kind: 'local_agent',
  }))
  on('agent.list', () => ({ value: roster as never }))
  on('tool.call', () => ({ result: {} }))

  await Promise.all(
    ['a1', 'a2', 'a1', 'a2'].map(agentId =>
      $.tool.call({ tool: 'Grep', pattern: 'x', agentId }),
    ),
  )

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const counts = await ui.findAll({ type: 'Text', text: /tool calls/ })
  expect(counts.map(one => one.text)).toEqual([
    '⛏ Mine · searching · 0s · 2 tool calls · last: Grep',
    '⛏ Mine · searching · 0s · 2 tool calls · last: Grep',
  ])
  await ui.unmount()
})

test('an agent the engine no longer lists is not left running', async ($, on) => {
  mock.clock(on)
  const toasts: string[] = []
  on('ui.toast', (_, e) => (toasts.push(e.text), { value: undefined }))
  let isListed = true
  on('agent.list', () => ({
    value: isListed
      ? [{ id: 'a1', type: 'web-fetch', description: 'Check license', status: 'running', kind: 'local_agent' } as never]
      : [],
  }))
  on('tool.call', () => ({ result: {} }))
  on('turn.complete', (_, e) => ({ text: e.answer }))

  await $.tool.call({ tool: 'Grep', pattern: 'x', agentId: 'a1' })
  isListed = false
  await $.turn.complete({ agentId: 'a1', turnId: 't1', answer: 'done', reason: 'answer', durationMs: 1, isAborted: false })

  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect((await ui.find({ type: 'Text', text: /Check license/ }))?.text).toBe(
    '✓ web-fetch · Check license',
  )
  await ui.unmount()
  expect(toasts).toEqual(['✓ web-fetch finished: Check license in 0s'])
})

test('the header counts each state, and busy agents come first', async ($, on) => {
  mock.clock(on)
  const roster = [
    { id: 'a1', type: 'Explore', description: 'Old done', status: 'completed', kind: 'local_agent' },
    { id: 'a2', type: 'Explore', description: 'Busy one', status: 'running', kind: 'local_agent' },
    { id: 'a3', type: 'Explore', description: 'Sleepy one', status: 'waiting', kind: 'local_agent' },
    { id: 'a4', type: 'Explore', description: 'Busy two', status: 'running', kind: 'local_agent' },
  ]
  on('agent.list', () => ({ value: roster as never }))
  on('tool.call', () => ({ result: {} }))
  await $.tool.call({ tool: 'Read', file_path: '/x', agentId: 'a2' })

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const tallies = await ui.findAll({ type: 'Text', text: /^[●◐✓✕] \d/ })
  expect(tallies.map(one => one.text)).toEqual(['● 2 working', '◐ 1 waiting', '✓ 1 done'])
  expect(await ui.find({ type: 'Text', text: /1 of 4 finished/ })).toBeTruthy()
  const titles = await ui.findAll({ type: 'Text', text: /Explore · / })
  expect(titles.map(one => one.text)).toEqual([
    '● Explore · Busy two',
    '● Explore · Busy one',
    '◐ Explore · Sleepy one',
    '✓ Explore · Old done',
  ])
  await ui.unmount()
})

test('a card shows how long its agent has run, fixed once it is done', async ($, on) => {
  const clock = mock.clock(on, { now: 1_000_000 })
  let status: 'running' | 'completed' = 'running'
  on('agent.list', () => ({
    value: [{ id: 'a1', type: 'Explore', description: 'Slow search', status, kind: 'local_agent' } as never],
  }))
  on('tool.call', () => ({ result: {} }))
  on('turn.complete', (_, e) => ({ text: e.answer }))

  const timeOf = async () => {
    const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
    const line = (await ui.find({ type: 'Text', text: /tool call/ }))?.text
    await ui.unmount()

    return line?.split(' · ')[2]
  }

  await $.tool.call({ tool: 'Grep', pattern: 'x', agentId: 'a1' })
  await clock.advance(45_000)
  expect(await timeOf()).toBe('45s')
  await clock.advance(89_000)
  expect(await timeOf()).toBe('2m 14s')

  status = 'completed'
  await $.turn.complete({ agentId: 'a1', turnId: 't1', answer: 'done', reason: 'answer', durationMs: 1, isAborted: false })
  await clock.advance(3_600_000)
  expect(await timeOf()).toBe('2m 14s')
})

test('a long run shows hours and minutes', async ($, on) => {
  const clock = mock.clock(on)
  on('agent.list', () => ({
    value: [{ id: 'a1', type: 'Explore', description: 'Long one', status: 'running', kind: 'local_agent' } as never],
  }))
  on('tool.call', () => ({ result: {} }))

  await $.tool.call({ tool: 'Read', file_path: '/x', agentId: 'a1' })
  await clock.advance((60 + 3) * 60_000 + 20_000)

  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect((await ui.find({ type: 'Text', text: /tool call/ }))?.text).toBe('📚 Library · reading · 1h 3m · 1 tool call · last: Read')
  await ui.unmount()
})

test('a subagent that finishes or fails says so once', async ($, on) => {
  const clock = mock.clock(on)
  const toasts: string[] = []
  on('ui.toast', (_, e) => (toasts.push(e.text), { value: undefined }))
  const status: Record<string, string> = { a1: 'running', a2: 'running' }
  on('agent.list', () => ({
    value: [
      { id: 'a1', type: 'Explore', description: 'Find usages', status: status.a1, kind: 'local_agent' },
      { id: 'a2', type: 'general-purpose', description: 'Deploy', status: status.a2, kind: 'local_agent' },
    ] as never,
  }))
  on('tool.call', () => ({ result: {} }))
  on('turn.complete', (_, e) => ({ text: e.answer }))
  const complete = (agentId: string) =>
    $.turn.complete({ agentId, turnId: 't', answer: 'ok', reason: 'answer', durationMs: 1, isAborted: false })

  await $.tool.call({ tool: 'Grep', pattern: 'x', agentId: 'a1' })
  await complete('a1')
  expect(toasts).toEqual([])

  await clock.advance(45_000)
  status.a1 = 'completed'
  status.a2 = 'killed'
  await complete('a1')
  await complete('a1')
  await complete('a2')
  expect(toasts).toEqual(['✓ Explore finished: Find usages in 45s', '✕ general-purpose failed: Deploy in 45s'])
})

test('an agent first seen already finished does not toast', async ($, on) => {
  mock.clock(on)
  const toasts: string[] = []
  on('ui.toast', (_, e) => (toasts.push(e.text), { value: undefined }))
  on('agent.list', () => ({
    value: [{ id: 'a1', type: 'Explore', description: 'Old', status: 'completed', kind: 'local_agent' } as never],
  }))
  on('turn.complete', (_, e) => ({ text: e.answer }))

  await $.turn.complete({ agentId: 'a1', turnId: 't', answer: 'ok', reason: 'answer', durationMs: 1, isAborted: false })
  expect(toasts).toEqual([])
})

test('clearing the camp takes finished agents away for good', async ($, on) => {
  mock.clock(on)
  const roster = [
    { id: 'a1', type: 'Explore', description: 'Done one', status: 'completed', kind: 'local_agent' },
    { id: 'a2', type: 'Explore', description: 'Busy one', status: 'running', kind: 'local_agent' },
    { id: 'a3', type: 'Explore', description: 'Broken one', status: 'failed', kind: 'local_agent' },
  ]
  on('agent.list', () => ({ value: roster as never }))
  on('tool.call', () => ({ result: {} }))
  on('turn.complete', (_, e) => ({ text: e.answer }))

  await $.tool.call({ tool: 'Read', file_path: '/x', agentId: 'a2' })

  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    expect(await ui.find({ key: 'clear-camp' })).toBeTruthy()
    await ui.unmount()
  }

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.press({ key: 'clear-camp' })
  await ui.unmount()

  // The engine still lists them; a refresh must not bring them back.
  await $.turn.complete({ agentId: 'a2', turnId: 't', answer: 'ok', reason: 'answer', durationMs: 1, isAborted: false })

  const after = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const titles = await after.findAll({ type: 'Text', text: /Explore · / })
  expect(titles.map(one => one.text)).toEqual(['● Explore · Busy one'])
  expect(await after.find({ key: 'clear-camp' })).toBeFalsy()
  await after.unmount()
})

test('an agent put back to work is timed and announced again', async ($, on) => {
  const clock = mock.clock(on, { now: 1_000_000 })
  const toasts: string[] = []
  on('ui.toast', (_, e) => (toasts.push(e.text), { value: undefined }))
  let status = 'running'
  on('agent.list', () => ({
    value: [{ id: 'a1', type: 'Explore', description: 'Dig', status, kind: 'local_agent' } as never],
  }))
  on('tool.call', () => ({ result: {} }))
  on('turn.complete', (_, e) => ({ text: e.answer }))
  // Any turn of an agent makes the pane look at the roster again.
  const become = async (next: string) => {
    status = next
    await $.turn.complete({ agentId: 'a1', turnId: 't', answer: 'ok', reason: 'answer', durationMs: 1, isAborted: false })
  }
  const card = async () => {
    const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
    const text = (await ui.find({ type: 'Text', text: /tool call/ }))?.text
    await ui.unmount()

    return text
  }

  await $.tool.call({ tool: 'Grep', pattern: 'x', agentId: 'a1' })
  await clock.advance(45_000)
  await become('completed')
  await clock.advance(600_000)
  await become('running')
  await clock.advance(20_000)
  expect(await card()).toBe('⛏ Mine · searching · 20s · 1 tool call · last: Grep')
  await clock.advance(10_000)
  await become('completed')
  expect(await card()).toBe('🔥 Camp · done · 30s · 1 tool call · last: Grep')
  expect(toasts).toEqual(['✓ Explore finished: Dig in 45s', '✓ Explore finished: Dig in 30s'])
})

test('the foot of the pane says which version is running', async ($, on) => {
  mock.clock(on)
  mock.store(on)
  on('ui.open', () => ({ value: { isPlaced: true } }) as never)
  on('command.register', () => ({ value: undefined }) as never)
  on('session.start', (_, e) => ({ cwd: e.cwd }) as never)
  on('agent.list', () => ({ value: [] }))
  let manifest = '{ "version": "1.2.3" }'
  const read: string[] = []
  on('fs.read', (_, e) => (read.push(e.path), { value: manifest }) as never)
  const foot = async (surface: 'terminal' | 'desktop') => {
    const ui = await $.ui.mount({ ...PANE, surface })
    const text = (await ui.find({ type: 'Text', text: /^v\d/ }))?.text
    await ui.unmount()

    return text
  }

  await $.session.start({ source: 'startup', cwd: '/x' } as never)
  expect(read.every(path => path.endsWith('/.claude-plugin/plugin.json'))).toBe(true)
  expect(await foot('desktop')).toBe('v1.2.3')
  expect(await foot('terminal')).toBe('v1.2.3')

  // An unreadable manifest leaves the foot out, and the pane works.
  manifest = 'not json'
  await $.session.start({ source: 'startup', cwd: '/x' } as never)
  expect(await foot('desktop')).toBe(undefined)
})
