import type { AgentRow } from '../types'
import { ANIMALS, FOLK, NORTH, SOUTH, WORKERS } from './assets'
import { MOODS, PLACES, moodOf, zoneOf, type Zone } from './places'

export { zoneOf, type Zone }

// Where the middle worker of each zone stands; the label hangs below.
const SPOTS: Record<Zone, readonly [number, number]> = {
  library: [56, 96],
  workshop: [248, 96],
  square: [152, 118],
  pond: [112, 182],
  mine: [72, 308],
  campfire: [222, 280],
}

const SIGNS: readonly (readonly [number, number, Zone])[] = [
  [64, 36, 'library'],
  [248, 36, 'workshop'],
  [48, 184, 'pond'],
  [48, 264, 'mine'],
  [264, 248, 'campfire'],
]

// Up to three stand in front, the newest; up to four more wait a step behind,
// between them, so a crowd shows before it is counted.
const SEATS = 3
const BACK_SEATS = 4
const STEP = 18
const BEHIND = 9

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
  animal('dog', 180, 290, 0.8) +
  // The hens peck on the grass between the road and the houses.
  animal('hen', 66, 348, 0.7) +
  animal('hen', 88, 352, 0.9) +
  animal('hen', 112, 349, 0.6)

const FONT = 'font-family="monospace"'

// A speech bubble over a head: the tool in use, or how the agent feels.
function bubble(x: number, y: number, text: string, ink: string, isFloating: boolean) {
  const width = Math.max(9, text.length * 3.4 + 5)
  const left = Math.min(Math.max(x - width / 2, 1), 319 - width)
  const bob = isFloating
    ? '<animateTransform attributeName="transform" type="translate" values="0 0;0 -1;0 0" dur="1.2s" repeatCount="indefinite"/>'
    : ''

  return (
    `<g>${rect(left, y, width, 8, '#fff')}${rect(left, y + 8, width, 1, '#333')}` +
    rect(x - 1, y + 8, 2, 2, '#fff') +
    `<text x="${left + width / 2}" y="${y + 6}" text-anchor="middle" font-size="5.5" ${FONT} fill="${ink}">${escape(text)}</text>${bob}</g>`
  )
}

function thought(row: AgentRow): readonly [string, string] {
  const mood = moodOf(row.status)
  if (mood === 'waiting') return ['zZ', '#2b8fbd']
  if (mood === 'done') return ['✓', '#2e7d32']
  if (mood === 'failed') return ['!', '#c62828']

  return [row.lastTool ?? '…', '#222']
}

function worker(x: number, y: number, row: AgentRow, id: string, bubbleAt?: number) {
  const mood = moodOf(row.status)
  const place = PLACES[zoneOf(row)]
  const title = escape(
    `${row.type} · ${row.description}\n${MOODS[mood].label} at the ${place.name.toLowerCase()} · ` +
      `${row.toolCount} tool calls${row.lastTool ? ` · last: ${row.lastTool}` : ''}`,
  )
  // Only a running agent marches in place.
  const body = mood === 'running' ? flipbook(id, x, y, 2, 0.4) : still(id, x, y)
  // A ring of the agent's color at its feet tells its state at a glance.
  const ring =
    `<ellipse cx="${x + 8}" cy="${y + 15}" rx="7" ry="2" fill="#000" opacity=".25"/>` +
    `<ellipse cx="${x + 8}" cy="${y + 15}" rx="7.5" ry="2.5" fill="none" stroke="${MOODS[mood].hex}" stroke-width="1"${mood === 'running' ? '' : ' opacity=".8"'}/>`
  const [text, ink] = thought(row)

  return `<g><title>${title}</title>${ring}${body}${bubbleAt === undefined ? '' : bubble(x + 8, bubbleAt, text, ink, mood === 'running')}</g>`
}

function label(x: number, y: number, text: string, fill: string, ink: string, stripe?: string) {
  const short = text.length > 18 ? `${text.slice(0, 17)}…` : text
  const width = short.length * 4.3 + 8 + (stripe ? 3 : 0)
  // Keeps the sign inside the map.
  const center = Math.min(Math.max(x, width / 2), 320 - width / 2)
  const left = center - width / 2

  return (
    `<rect x="${left + 1}" y="${y + 1}" width="${width}" height="11" fill="#000" opacity=".2"/>` +
    rect(left, y, width, 11, fill) +
    rect(left, y + 11, width, 1, '#333') +
    (stripe ? rect(left, y, 2, 11, stripe) : '') +
    `<text x="${center + (stripe ? 1.5 : 0)}" y="${y + 8}" text-anchor="middle" font-size="7" ${FONT} fill="${ink}">${escape(short)}</text>`
  )
}

// A wooden sign, with a badge for how many agents are there now.
function sign(x: number, y: number, zone: Zone, count: number) {
  const { name, color } = PLACES[zone]
  const width = name.length * 4.3 + 8
  const badge = count
    ? `<circle cx="${x + width / 2 + 2}" cy="${y + 1}" r="4.5" fill="${color}" stroke="#fff" stroke-width="1"/>` +
      `<text x="${x + width / 2 + 2}" y="${y + 3}" text-anchor="middle" font-size="6" font-weight="bold" ${FONT} fill="#fff">${count > 9 ? '9+' : count}</text>`
    : ''

  return label(x, y, name, '#8a5a2b', '#fff') + rect(x - width / 2, y, width, 1, '#b07a43') + badge
}

// Each busy place shows it: smoke and sparks at the workshop, pages flying
// over the library, dust at the mine. Empty places stay still.
const blink = (x: number, y: number, color: string, seconds: number, offset: number) => {
  const values = Array.from({ length: 4 }, (_, i) => (i === offset % 4 ? '1' : '0')).join(';')

  return rect(x, y, 2, 2, color, cycle('opacity', values, seconds))
}

const rise = (x: number, y: number, size: number, color: string, seconds: number, delay: number) =>
  `<rect x="${x}" y="${y}" width="${size}" height="${size}" fill="${color}" opacity="0">` +
  `<animate attributeName="y" values="${y};${y - 14}" dur="${seconds}s" begin="${delay}s" repeatCount="indefinite"/>` +
  `<animate attributeName="opacity" values="0;.8;0" dur="${seconds}s" begin="${delay}s" repeatCount="indefinite"/></rect>`

const BUSY: Partial<Record<Zone, () => string>> = {
  workshop: () =>
    rise(218, 54, 4, '#e6e6e6', 2.4, 0) +
    rise(221, 54, 3, '#f4f4f4', 2.4, 1.2) +
    [0, 1, 2, 3].map(i => blink(226 + (i % 2) * 5, 80 + (i >> 1) * 4, '#ffe25a', 0.6, i)).join(''),
  library: () => rise(100, 58, 3, '#ffffff', 3, 0) + rise(106, 60, 2, '#fff6c0', 3, 1.5),
  mine: () => rise(34, 308, 3, '#d9c4a3', 1.8, 0) + rise(44, 308, 3, '#c9b291', 1.8, 0.9),
  square: () => rise(146, 132, 2, '#f0dcb4', 1.4, 0) + rise(170, 132, 2, '#f0dcb4', 1.4, 0.7),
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
  let effects = ''
  const workers = new Set<number>()
  const counts = new Map<Zone, number>()
  for (const row of rows) counts.set(zoneOf(row), (counts.get(zoneOf(row)) ?? 0) + 1)

  for (const zone of Object.keys(SPOTS) as Zone[]) {
    const [x, y] = SPOTS[zone]
    // The newest arrivals are the ones worth a seat.
    const here = rows.filter(row => zoneOf(row) === zone)
    const front = here.slice(-SEATS)
    const back = here.slice(-(SEATS + BACK_SEATS), -SEATS)
    const last = front[front.length - 1]
    if (!last || !isHere(y)) continue
    if (here.some(row => moodOf(row.status) === 'running')) effects += BUSY[zone]?.() ?? ''

    const line = (seated: readonly AgentRow[], rowY: number) =>
      seated.forEach((row, i) => {
        const who = rows.indexOf(row) % WORKERS.length
        workers.add(who)
        // Bubbles would overlap in a crowd; the newest arrival speaks for it,
        // above the heads of the row behind.
        const bubbleAt = row === last ? y - 11 - (back.length ? BEHIND : 0) : undefined
        actors += worker(x + i * STEP - ((seated.length - 1) * STEP) / 2, rowY, row, `w${who}`, bubbleAt)
      })
    // The back row is drawn first, so the front row stands over it.
    line(back, y - BEHIND)
    line(front, y)
    const extra = here.length - front.length - back.length
    const text = extra ? `+${extra} more here` : last.description
    actors += label(x + 8, y + 19, text, '#fff', '#222', MOODS[moodOf(last.status)].hex)
  }

  // Only the frames this half shows are sent.
  const folk = part === 0 ? [0, 1, 2] : [3]
  const animals = part === 0 ? (['cat'] as const) : (['dog', 'hen'] as const)
  const defs =
    [...workers].map(i => define(`w${i}`, steps(WORKERS[i]!))).join('') +
    folk.map(i => define(`f${i}-left`, steps(FOLK[i]!.left)) + define(`f${i}-right`, steps(FOLK[i]!.right))).join('') +
    animals.map(name => define(name, ANIMALS[name])).join('')
  const signs = SIGNS.filter(([, y]) => isHere(y))
    .map(([x, y, zone]) => sign(x, y, zone, counts.get(zone) ?? 0))
    .join('')
  const scene = (part === 0 ? NORTH + northLife() : SOUTH + southLife()) + effects + signs + actors

  return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="448" viewBox="0 ${top} 320 224" shape-rendering="crispEdges"><defs>${defs}</defs>${scene}</svg>`
}
