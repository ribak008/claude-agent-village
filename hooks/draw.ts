import type { AgentRow, Lang, Theme } from '../types'
import { moodOf, zoneOf, type Zone } from './places'
import { WORDS } from './words'

export type Point = readonly [x: number, y: number]

// What every theme's map shares: SVG helpers, who stands where, and what an
// agent says.

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }
export const escape = (text: string) => text.replace(/[&<>"]/g, c => ENTITIES[c]!)

// One Svg element holds 131072 bytes; past this many a drawing sheds what is
// only for show.
export const CROWDED = 122_880

export const FONT = 'font-family="monospace"'

export const rect = (x: number, y: number, w: number, h: number, fill: string, inner = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}">${inner}</rect>`

export const cycle = (attribute: string, values: string, seconds: number) =>
  `<animate attributeName="${attribute}" values="${values}" dur="${seconds}s" calcMode="discrete" repeatCount="indefinite"/>`

export const blink = (x: number, y: number, color: string, seconds: number, offset: number) => {
  const values = Array.from({ length: 4 }, (_, i) => (i === offset % 4 ? '1' : '0')).join(';')

  return rect(x, y, 2, 2, color, cycle('opacity', values, seconds))
}

export const rise = (x: number, y: number, size: number, color: string, seconds: number, delay: number) =>
  `<rect x="${x}" y="${y}" width="${size}" height="${size}" fill="${color}" opacity="0">` +
  `<animate attributeName="y" values="${y};${y - 14}" dur="${seconds}s" begin="${delay}s" repeatCount="indefinite"/>` +
  `<animate attributeName="opacity" values="0;.8;0" dur="${seconds}s" begin="${delay}s" repeatCount="indefinite"/></rect>`

// Pixels flying out of a point, again and again.
export const burst = (x: number, y: number, radius: number, color: string, seconds: number, delay: number) =>
  Array.from({ length: 8 }, (_, i) => {
    const fly = (attribute: string, from: number, way: number) =>
      `<animate attributeName="${attribute}" values="${from};${(from + way * radius).toFixed(1)}" dur="${seconds}s" begin="${delay}s" repeatCount="indefinite"/>`

    return (
      `<rect x="${x}" y="${y}" width="2" height="2" fill="${color}" opacity="0">` +
      fly('x', x, Math.cos((i * Math.PI) / 4)) +
      fly('y', y, Math.sin((i * Math.PI) / 4)) +
      `<animate attributeName="opacity" values="1;1;0" dur="${seconds}s" begin="${delay}s" repeatCount="indefinite"/></rect>`
    )
  }).join('')

// A hop of joy, for the inside of a group.
export const HOP =
  '<animateTransform attributeName="transform" type="translate" values="0 0;0 -4;0 0" dur=".5s" repeatCount="indefinite"/>'

// Up to three stand in front, the newest; up to four more wait a step behind,
// between them, so a crowd shows before it is counted.
const SEATS = 3
const BACK_SEATS = 4
export const STEP = 18
export const BEHIND = 9

// The newest arrivals are the ones worth a seat.
export const rowsOf = (here: readonly AgentRow[]) => ({
  front: here.slice(-SEATS),
  back: here.slice(-(SEATS + BACK_SEATS), -SEATS),
})

// Where each of those in a place stands, around the middle of its front row.
export function seats(front: readonly AgentRow[], back: readonly AgentRow[], [x, y]: Point) {
  const line = (seated: readonly AgentRow[], rowY: number) =>
    seated.map((row, i) => [row, [x + i * STEP - ((seated.length - 1) * STEP) / 2, rowY]] as const)

  // The back row comes first, so the front row is drawn over it.
  return new Map<AgentRow, Point>([...line(back, y - BEHIND), ...line(front, y)])
}

// Who speaks for a place: the newest one already there, else no one yet.
export const speakerOf = (front: readonly AgentRow[], walking: ReadonlyMap<AgentRow, unknown>) =>
  front.filter(row => !walking.has(row)).at(-1)

// Out of sight for some seconds: it needs no redraw to show up.
export const after = (seconds: number, svg: string) =>
  `<g display="none"><set attributeName="display" to="inline" begin="${seconds}s" fill="freeze"/>${svg}</g>`

export function crowd(rows: readonly AgentRow[], zone: Zone, lang: Lang) {
  const here = rows.filter(row => zoneOf(row) === zone)
  const { front, back } = rowsOf(here)
  const last = front[front.length - 1]
  const extra = here.length - front.length - back.length

  return {
    here,
    front,
    back,
    last,
    isBusy: here.some(row => moodOf(row.status) === 'running'),
    text: extra ? WORDS[lang].more(extra) : (last?.description ?? ''),
  }
}

// The words of a bubble: the tool in use, or how the agent feels.
export function thought(row: AgentRow) {
  const mood = moodOf(row.status)
  if (mood === 'waiting') return 'zZ'
  if (mood === 'done') return '✓'
  if (mood === 'failed') return '!'
  if (row.quietSince !== undefined) return '?'

  return row.lastTool ?? '…'
}

const TITLE_KEPT = 80
const brief = (text: string) => (text.length > TITLE_KEPT ? `${text.slice(0, TITLE_KEPT - 1)}…` : text)

// Kept short: a drawing has a size limit, and a description has none.
export function tooltip(row: AgentRow, theme: Theme, lang: Lang) {
  const { at, calls, last, moods, places } = WORDS[lang]
  const facts = [
    at(moods[moodOf(row.status)], places[theme][zoneOf(row)].name),
    calls(row.toolCount),
    ...(row.lastTool ? [last(brief(row.lastTool))] : []),
  ]

  return `<title>${escape(`${brief(row.type)} · ${brief(row.description)}\n${facts.join(' · ')}`)}</title>`
}
