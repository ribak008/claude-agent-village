import type { AgentRow } from '../types'
import { MOODS, moodOf, zoneOf, type Zone } from './places'

// What every theme's map shares: SVG helpers, who stands where, and what an
// agent says.

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }
export const escape = (text: string) => text.replace(/[&<>"]/g, c => ENTITIES[c]!)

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

export function crowd(rows: readonly AgentRow[], zone: Zone) {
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
    text: extra ? `+${extra} more here` : (last?.description ?? ''),
  }
}

// The words of a bubble: the tool in use, or how the agent feels.
export function thought(row: AgentRow) {
  const mood = moodOf(row.status)
  if (mood === 'waiting') return 'zZ'
  if (mood === 'done') return '✓'
  if (mood === 'failed') return '!'

  return row.lastTool ?? '…'
}

export const tooltip = (row: AgentRow, place: string) =>
  `<title>${escape(
    `${row.type} · ${row.description}\n${MOODS[moodOf(row.status)].label} at the ${place.toLowerCase()} · ` +
      `${row.toolCount} tool calls${row.lastTool ? ` · last: ${row.lastTool}` : ''}`,
  )}</title>`
