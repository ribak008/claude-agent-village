import { expect, mock, test } from 'claude-code/testing'

import { city } from './city'
import { hasLetters } from './letters'
import { reef } from './reef'
import { village } from './village'
import { WORDS } from './words'
import type { AgentRow, Lang } from '../types'

const LANGS = Object.keys(WORDS) as Lang[]
const row = (over: Partial<AgentRow>): AgentRow => ({
  id: 'a1', type: 'Explore', description: 'Dig', status: 'running', lastTool: 'Read', toolCount: 3, ...over,
})

test('the drawn signs have a letter for every name, in every language', () => {
  for (const lang of LANGS)
    for (const { name } of [WORDS[lang].places.neon, WORDS[lang].places.reef].flatMap(one => Object.values(one))) expect([name, hasLetters(name)]).toEqual([name, true])
})

test('the maps speak the language asked, whatever was asked before', () => {
  const rows = Array.from({ length: 9 }, (_, i) => row({ id: `a${i}` }))
  const text = (draw: typeof city, lang: Lang) => draw(rows, 0, lang)[0]
  for (const draw of [village, city, reef]) {
    expect(text(draw, 'es').includes('+2 más aquí')).toBe(true)
    expect(text(draw, 'en').includes('+2 more here')).toBe(true)
    expect(text(draw, 'en')).toBe(draw(rows)[0])
    expect(text(draw, 'es')).toBe(text(draw, 'es'))
  }
  expect(village(rows, 0, 'es')[0].includes('trabajando · Biblioteca · 3 herramientas · última: Read')).toBe(true)
  expect(village(rows, 0, 'es')[0].includes('>Biblioteca</text>')).toBe(true)
})

test('the pane speaks Spanish when told, all of it, and remembers', async ($, on) => {
  const clock = mock.clock(on, { now: 1_000_000 })
  const kept: unknown[] = []
  const titles: string[] = []
  const toasts: string[] = []
  on('store.set', (_, e) => (kept.push([e.key, e.value]), { value: { isSet: true } }) as never)
  on('ui.open', (_, e) => (titles.push(`${(e as { title?: string }).title}`), { value: { isPlaced: true } }) as never)
  on('ui.toast', (_, e) => (toasts.push(e.text), { value: undefined }))
  on('tool.call', () => ({ result: {} }))
  let status = 'running'
  on('agent.list', () => ({
    value: [
      { id: 'a1', type: 'Explore', description: 'X', status, kind: 'local_agent' },
      { id: 'a2', type: 'Plan', description: 'Y', status: 'running', kind: 'local_agent', parentId: 'a1' },
    ] as never,
  }))
  const say = async (args: string) => (await $.command.run({ command: 'agents-monitor', args } as never)).text
  const seen = async () => {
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
    const texts = [
      ...(await ui.findAll({ type: 'Text' })).map(one => one.text),
      ...(await ui.findAll({ type: 'Button' })).map(one => one.text),
      ...(await ui.findAll({ type: 'Svg' })).map(one => `${one.props.alt}`),
    ]
    await ui.unmount()

    return texts.join('\n')
  }

  await $.tool.call({ tool: 'Bash', command: 'ls', agentId: 'a1' })
  expect(await say('lang fr')).toBe('No language called "fr". Available: en, es.')
  expect(await say('lang es')).toBe('El panel ahora habla español.')
  expect(await say('lang')).toBe('Idioma: es. Disponibles: en, es.')
  expect(await say('')).toBe('Panel de subagentes abierto.')
  expect(titles.at(-1)).toBe('Subagentes')
  await clock.advance(45_000)
  status = 'completed'
  await say('')
  expect(toasts).toEqual(['✓ Explore terminó: X en 45s'])

  for (const theme of ['village', 'neon', 'reef'] as const) {
    expect(await say(`theme ${theme}`)).toBe(`Tema cambiado a ${theme}.`)
    const text = await seen()
    expect(text.includes(WORDS.es.places[theme].campfire.name)).toBe(true)
    expect(text.includes('en el equipo rosa')).toBe(true)
    // No English word of the pane is left.
    expect(/\b(working|waiting|done|failed|finished|tool|calls?|last|View|Clear|half|team|pet|quiet)\b/.exec(text)).toBe(null)
  }
  expect(kept).toEqual([['lang', 'es'], ['theme', 'village'], ['theme', 'neon'], ['theme', 'reef']])
  expect(await say('lang en')).toBe('The pane now speaks English.')
})

test('a new session speaks the language kept from the last one', async ($, on) => {
  mock.clock(on)
  mock.store(on, { lang: 'es' })
  const about: string[] = []
  on('ui.open', () => ({ value: { isPlaced: true } }) as never)
  on('command.register', (_, e) => (about.push(e.description), { value: undefined }) as never)
  on('session.start', (_, e) => ({ cwd: e.cwd }) as never)
  on('agent.list', () => ({ value: [] }))
  await $.session.start({ source: 'startup', cwd: '/x' } as never)
  expect(about).toEqual([WORDS.es.about])
})
