import { expect, test } from 'claude-code/testing'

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
      'running · Explore · Find config files',
    )
    expect((await ui.find({ type: 'Text', text: /Grep/ }))?.text).toBe('1 tool calls · last: Grep')
    await ui.unmount()
  }

  status = 'completed'
  await $.turn.complete({ agentId: 'a1', turnId: 't1', answer: 'done', reason: 'answer', durationMs: 1, isAborted: false })

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect((await ui.find({ type: 'Text', text: /Find config files/ }))?.text).toBe(
    'completed · Explore · Find config files',
  )
  await ui.unmount()
})

test('the pane says when there are no subagents', async ($, on) => {
  on('agent.list', () => ({ value: [] }))

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect((await ui.find({ type: 'Text' }))?.text).toBe('No subagents yet.')
  await ui.unmount()
})

test('parallel subagents keep every tool call', async ($, on) => {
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
    '2 tool calls · last: Grep',
    '2 tool calls · last: Grep',
  ])
  await ui.unmount()
})

test('an agent the engine no longer lists is not left running', async ($, on) => {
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
    'completed · web-fetch · Check license',
  )
  await ui.unmount()
})
