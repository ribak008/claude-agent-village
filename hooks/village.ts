import type { AgentRow } from '../types'
import { ANIMALS, FOLK, NORTH, SOUTH, WORKERS } from './assets'

export type Zone = 'library' | 'workshop' | 'mine' | 'campfire' | 'pond' | 'square'

const TOOL_ZONES: Record<string, Zone> = {
  Read: 'library',
  WebFetch: 'library',
  WebSearch: 'library',
  Edit: 'workshop',
  Write: 'workshop',
  NotebookEdit: 'workshop',
  Grep: 'mine',
  Glob: 'mine',
}

const FINISHED = ['completed', 'failed', 'killed']

export function zoneOf({ status, lastTool }: AgentRow): Zone {
  if (FINISHED.includes(status)) return 'campfire'
  if (status === 'waiting' || status === 'idle') return 'pond'

  return TOOL_ZONES[lastTool ?? ''] ?? 'square'
}

// Where the middle worker of each zone stands; the label hangs below.
const SPOTS: Record<Zone, readonly [number, number]> = {
  library: [56, 96],
  workshop: [248, 96],
  square: [152, 118],
  pond: [112, 182],
  mine: [72, 308],
  campfire: [244, 272],
}

const SIGNS: readonly (readonly [number, number, string])[] = [
  [64, 36, 'Library'],
  [248, 36, 'Workshop'],
  [48, 184, 'River'],
  [48, 264, 'Mine'],
  [264, 248, 'Camp'],
]

const SEATS = 3

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }
const escape = (text: string) => text.replace(/[&<>"]/g, c => ENTITIES[c]!)

const rect = (x: number, y: number, w: number, h: number, fill: string, inner = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}">${inner}</rect>`

const cycle = (attribute: string, values: string, seconds: number) =>
  `<animate attributeName="${attribute}" values="${values}" dur="${seconds}s" calcMode="discrete" repeatCount="indefinite"/>`

// Frames are defined once and shown one at a time, `order` telling when.
// A walk alternates its two steps; all four frames would not fit.
const steps = (frames: readonly string[]) => [frames[1]!, frames[3]!]

const define = (id: string, frames: readonly string[]) =>
  frames.map((paths, i) => `<g id="${id}-${i}">${paths}</g>`).join('')

function flipbook(id: string, x: number, y: number, count: number, seconds: number) {
  return Array.from({ length: count }, (_, shown) => {
    const values = Array.from({ length: count }, (_, i) => (i === shown ? 'inline' : 'none'))

    return (
      `<use href="#${id}-${shown}" x="${x}" y="${y}" display="${values[0]}">` +
      `${cycle('display', values.join(';'), seconds)}</use>`
    )
  }).join('')
}

const still = (id: string, x: number, y: number) => `<use href="#${id}-0" x="${x}" y="${y}"/>`

// A villager goes to the far point and back, facing the way it walks.
function walker(id: string, from: readonly [number, number], to: readonly [number, number], seconds: number) {
  const [there, back] = from[0] > to[0] ? ['left', 'right'] : ['right', 'left']
  const leg = (side: string, values: string) =>
    `<g>${flipbook(`${id}-${side}`, 0, 0, 2, 0.4)}${cycle('display', values, seconds)}</g>`

  return (
    `<g>${leg(there!, 'inline;none')}<g display="none">${flipbook(`${id}-${back}`, 0, 0, 2, 0.4)}${cycle('display', 'none;inline', seconds)}</g>` +
    `<animateTransform attributeName="transform" type="translate" values="${from.join(' ')};${to.join(' ')};${from.join(' ')}" dur="${seconds}s" repeatCount="indefinite"/></g>`
  )
}

const animal = (id: string, x: number, y: number, seconds: number) => flipbook(id, x, y, 2, seconds)

const northLife = () =>
  [24, 104, 196, 280]
    .map((x, i) => rect(x, 188 + (i % 2) * 14, 8, 1, '#ffffff', cycle('x', `${x};${x + 6};${x + 12}`, 1.6 + i * 0.3)))
    .join('') +
  walker('f0', [8, 118], [126, 118], 14) +
  walker('f1', [292, 126], [180, 126], 17) +
  walker('f2', [154, 40], [154, 196], 18) +
  animal('cat', 208, 100, 1.1)

const southLife = () =>
  rect(268, 278, 14, 3, '#8a5a2b') +
  rect(270, 268, 10, 10, '#ff8a2e', cycle('height', '10;8;9', 0.5)) +
  rect(273, 272, 4, 6, '#ffe25a', cycle('y', '272;271;273', 0.4)) +
  walker('f3', [20, 326], [290, 326], 30) +
  animal('dog', 196, 286, 0.8) +
  animal('hen', 40, 384, 0.7) +
  animal('hen', 60, 392, 0.9) +
  animal('hen', 262, 388, 0.6)

function worker(x: number, y: number, row: AgentRow, id: string) {
  const title = escape(`${row.status} · ${row.type} · ${row.description}`)
  // Only a running agent marches in place.
  const body = row.status === 'running' ? flipbook(id, x, y, 2, 0.4) : still(id, x, y)
  const shadow = `<ellipse cx="${x + 8}" cy="${y + 15}" rx="7" ry="2" fill="#000" opacity=".25"/>`

  return `<g><title>${title}</title>${shadow}${body}</g>`
}

function label(x: number, y: number, text: string, fill: string, ink: string) {
  const short = text.length > 18 ? `${text.slice(0, 17)}…` : text
  const width = short.length * 4.3 + 8
  // Keeps the sign inside the map.
  const center = Math.min(Math.max(x, width / 2), 320 - width / 2)

  return (
    rect(center - width / 2, y, width, 11, fill) +
    rect(center - width / 2, y + 11, width, 1, '#333') +
    `<text x="${center}" y="${y + 8}" text-anchor="middle" font-size="7" font-family="monospace" fill="${ink}">${escape(short)}</text>`
  )
}

// The map is two drawings, north and south: one would exceed the size a
// single Svg element may have.
export function village(rows: readonly AgentRow[]): [string, string] {
  return [half(rows, 0), half(rows, 1)]
}

function half(rows: readonly AgentRow[], part: 0 | 1) {
  const top = part * 224
  const isHere = (y: number) => y >= top && y < top + 224
  let actors = ''
  let workers = new Set<number>()

  for (const zone of Object.keys(SPOTS) as Zone[]) {
    const [x, y] = SPOTS[zone]
    // The newest arrivals are the ones worth a seat.
    const here = rows.filter(row => zoneOf(row) === zone)
    const seated = here.slice(-SEATS)
    const last = seated[seated.length - 1]
    if (!last || !isHere(y)) continue

    seated.forEach((row, i) => {
      const who = rows.indexOf(row) % WORKERS.length
      workers.add(who)
      actors += worker(x + i * 18 - (seated.length - 1) * 9, y, row, `w${who}`)
    })
    const extra = here.length - seated.length
    actors += label(x + 8, y + 19, extra ? `+${extra} more here` : last.description, '#fff', '#222')
  }

  // Only the frames this half shows are sent.
  const folk = part === 0 ? [0, 1, 2] : [3]
  const animals = part === 0 ? (['cat'] as const) : (['dog', 'hen'] as const)
  const defs =
    [...workers].map(i => define(`w${i}`, steps(WORKERS[i]!))).join('') +
    folk.map(i => define(`f${i}-left`, steps(FOLK[i]!.left)) + define(`f${i}-right`, steps(FOLK[i]!.right))).join('') +
    animals.map(name => define(name, ANIMALS[name])).join('')
  const signs = SIGNS.filter(([, y]) => isHere(y))
    .map(([x, y, name]) => label(x, y, name, '#8a5a2b', '#fff'))
    .join('')
  const scene = (part === 0 ? NORTH + northLife() : SOUTH + southLife()) + signs + actors

  return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="448" viewBox="0 ${top} 320 224" shape-rendering="crispEdges"><defs>${defs}</defs>${scene}</svg>`
}
