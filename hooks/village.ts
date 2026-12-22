import type { AgentRow, Lang } from '../types'
import { ANIMALS, FOLK, NORTH, SOUTH, WORKERS } from './assets'
import { BEHIND, FONT, HOP, STEP, after, blink, crowd, cycle, escape, rect, rise, seats, speakerOf, thought, tooltip, type Point } from './draw'
import { MARK_LIFT, defineMarks, families, marks } from './family'
import { MOODS, THEMES, isNews, moodOf, zoneOf, type Mood, type Zone } from './places'
import { QUIET_TAG, quietTag } from './quiet'
import { WORDS } from './words'
import { isCrossing, walks, walkway, type Streets, type Walk } from './walk'

export { zoneOf, type Zone }

const PLACES = THEMES.village.places

// Where the middle worker of each zone stands; the label hangs below.
const SPOTS: Record<Zone, readonly [number, number]> = {
  library: [56, 96],
  workshop: [248, 96],
  square: [152, 118],
  pond: [112, 182],
  mine: [72, 308],
  campfire: [222, 280],
  forge: [240, 410],
}

// The roads, for a villager's top left corner: the trunk is the path from the
// gate over the bridge. River guests get in from the bridge.
const STREETS: Streets = {
  trunk: 152,
  spots: SPOTS,
  lanes: { library: 124, workshop: 124, square: 118, pond: 182, mine: 331, campfire: 280, forge: 410 },
}

const SIGNS: readonly (readonly [number, number, Zone])[] = [
  [64, 36, 'library'],
  [248, 36, 'workshop'],
  [48, 184, 'pond'],
  [48, 264, 'mine'],
  [264, 248, 'campfire'],
  [280, 372, 'forge'],
]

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
  animal('cat', 208, 100, 1.1)

const southLife = () =>
  rect(268, 278, 14, 3, '#8a5a2b') +
  rect(270, 268, 10, 10, '#ff8a2e', cycle('height', '10;8;9', 0.5)) +
  rect(273, 272, 4, 6, '#ffe25a', cycle('y', '272;271;273', 0.4)) +
  animal('dog', 180, 290, 0.8) +
  // The hens peck on the grass between the road and the houses.
  animal('hen', 66, 348, 0.7) +
  animal('hen', 88, 352, 0.9) +
  animal('hen', 112, 349, 0.6)

// Townsfolk out for a stroll, by half: who, and from where to where.
const STROLLS = [
  () =>
    walker('f0', [8, 118], [126, 118], 14) +
    walker('f1', [292, 126], [180, 126], 17) +
    walker('f2', [154, 40], [154, 196], 18),
  () => walker('f3', [20, 326], [290, 326], 30),
]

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

const INK = { running: '#222', waiting: '#2b8fbd', done: '#2e7d32', failed: '#c62828' }

// A worker's march and the ring at its feet are defined once and used by all:
// with everyone on the move there is no room to spell them out each time.
const march = (id: string) => `<g id="${id}-m">${flipbook(id, 0, 0, 2, 0.4)}</g>`

// A ring of the agent's color tells its state at a glance.
const rings = (Object.keys(MOODS) as Mood[])
  .map(
    mood =>
      `<g id="r-${mood}"><ellipse cx="8" cy="15" rx="7" ry="2" fill="#000" opacity=".25"/>` +
      `<ellipse cx="8" cy="15" rx="7.5" ry="2.5" fill="none" stroke="${MOODS[mood].hex}" stroke-width="1"${mood === 'running' ? '' : ' opacity=".8"'}/></g>`,
  )
  .join('')

function worker(x: number, y: number, row: AgentRow, id: string, isFresh: boolean, isWalking: boolean) {
  const mood = moodOf(row.status)
  // Only a running agent marches in place, and not one gone quiet.
  const pose = (mood === 'running' && row.quietSince === undefined) || isWalking ? `<use href="#${id}-m" x="${x}" y="${y}"/>` : still(id, x, y)
  const body = !isFresh || isWalking
    ? pose
    : mood === 'done'
      ? `<g>${pose}${HOP}</g>`
      : rise(x + 4, y, 4, '#2b2b2b', 1.6, 0) + pose + rise(x + 9, y + 1, 3, '#4a4a4a', 1.6, 0.6)

  return `<use href="#r-${mood}" x="${x}" y="${y}"/>${body}`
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
function sign(x: number, y: number, zone: Zone, count: number, lang: Lang) {
  const { color } = PLACES[zone]
  const { name } = WORDS[lang].places.village[zone]
  const width = name.length * 4.3 + 8
  const badge = count
    ? `<circle cx="${x + width / 2 + 2}" cy="${y + 1}" r="4.5" fill="${color}" stroke="#fff" stroke-width="1"/>` +
      `<text x="${x + width / 2 + 2}" y="${y + 3}" text-anchor="middle" font-size="6" font-weight="bold" ${FONT} fill="#fff">${count > 9 ? '9+' : count}</text>`
    : ''

  return label(x, y, name, '#8a5a2b', '#fff') + rect(x - width / 2, y, width, 1, '#b07a43') + badge
}

// Each busy place shows it: smoke and sparks at the workshop, pages flying
// over the library, dust at the mine. Empty places stay still.
const BUSY: Partial<Record<Zone, () => string>> = {
  workshop: () =>
    rise(218, 54, 4, '#e6e6e6', 2.4, 0) +
    rise(221, 54, 3, '#f4f4f4', 2.4, 1.2) +
    [0, 1, 2, 3].map(i => blink(226 + (i % 2) * 5, 80 + (i >> 1) * 4, '#ffe25a', 0.6, i)).join(''),
  forge: () =>
    rise(272, 364, 4, '#5a5a5a', 2, 0) +
    rise(284, 364, 3, '#8a8a8a', 2, 0.7) +
    [0, 1, 2, 3].map(i => blink(274 + (i % 2) * 9, 402 + (i >> 1) * 5, '#ffb52e', 0.6, i)).join(''),
  library: () => rise(100, 58, 3, '#ffffff', 3, 0) + rise(106, 60, 2, '#fff6c0', 3, 1.5),
  mine: () => rise(34, 308, 3, '#d9c4a3', 1.8, 0) + rise(44, 308, 3, '#c9b291', 1.8, 0.9),
  square: () => rise(146, 132, 2, '#f0dcb4', 1.4, 0) + rise(170, 132, 2, '#f0dcb4', 1.4, 0.7),
}

const CONFETTI = ['#ff5d73', '#ffd23f', '#3bceac', '#4d9de0', '#ffffff', '#b565d9']

// Confetti over the camp, already in the air when it is drawn.
const confetti = () =>
  Array.from({ length: 32 }, (_, i) => {
    const x = 182 + ((i * 37) % 96)
    const seconds = 1.6 + (i % 4) * 0.2
    const begin = `begin="-${((i * 7) % 16) / 10}s"`

    return (
      `<rect x="${x}" y="238" width="3" height="${2 + (i % 2)}" fill="${CONFETTI[i % CONFETTI.length]}">` +
      `<animate attributeName="y" values="238;296" dur="${seconds}s" ${begin} repeatCount="indefinite"/>` +
      `<animate attributeName="x" values="${x};${x + 3};${x}" dur=".8s" ${begin} repeatCount="indefinite"/></rect>`
    )
  }).join('')

// The map is two drawings, north and south: one would exceed the size a
// single Svg element may have.
const CROWDED = 122_880

// `now` tells who has just ended.
export function village(rows: readonly AgentRow[], now = 0, lang: Lang = 'en'): [string, string] {
  const walking = walks(rows, now, STREETS)

  // One Svg element holds 131072 bytes. With a great crowd on the move the
  // strolling townsfolk, the heaviest thing that is only there for show, stay
  // home so that every agent fits.
  const fit = (part: 0 | 1) => {
    const full = half(rows, part, now, walking, true, lang)

    return new TextEncoder().encode(full).length > CROWDED ? half(rows, part, now, walking, false, lang) : full
  }

  return [fit(0), fit(1)]
}

function half(rows: readonly AgentRow[], part: 0 | 1, now: number, walking: ReadonlyMap<AgentRow, Walk>, hasStrollers: boolean, lang: Lang) {
  const top = part * 224
  const isHere = (y: number) => y >= top && y < top + 224
  let actors = ''
  let effects = ''
  const workers = new Set<number>()
  const kin = families(rows)
  const used = new Set<string>()
  // Over everyone, so that a crowd does not hide them.
  let tags = ''
  const counts = new Map<Zone, number>()
  for (const row of rows) counts.set(zoneOf(row), (counts.get(zoneOf(row)) ?? 0) + 1)

  const stand = (row: AgentRow, [x, y]: Point, walk?: Walk) => {
    const who = rows.indexOf(row) % WORKERS.length
    workers.add(who)

    return (
      // Nobody can point at one on the move, so its tooltip waits.
      (walk ? walkway(walk, x, y) : `<g>${tooltip(row, 'village', lang)}`) +
      `${worker(x, y, row, `w${who}`, isNews(row, now), walk !== undefined)}` +
      `${marks(kin.get(row), [x + 3, y - 5], [x + 14, y - 7], used)}</g>`
    )
  }

  for (const zone of Object.keys(SPOTS) as Zone[]) {
    const [x, y] = SPOTS[zone]
    const { here, front, back, last, isBusy, text } = crowd(rows, zone, lang)
    if (!last || !isHere(y)) continue
    if (isBusy) effects += BUSY[zone]?.() ?? ''
    if (here.some(row => moodOf(row.status) === 'done' && isNews(row, now) && !walking.has(row))) effects += confetti()

    for (const [row, seat] of seats(front, back, [x, y])) {
      if (walking.has(row)) continue
      actors += stand(row, seat)
      if (row.quietSince !== undefined) tags += quietTag(seat[0] + 11, seat[1] + 6)
    }
    // Bubbles would overlap in a crowd; the newest one here speaks for it,
    // above the heads of the row behind. If all are still on their way, the
    // last one speaks when it arrives.
    const speaker = speakerOf(front, walking) ?? last
    const walk = walking.get(speaker)
    const mood = moodOf(speaker.status)
    const seatX = x + (front.indexOf(speaker) - (front.length - 1) / 2) * STEP
    const lift = (back.length ? back : front).some(row => kin.has(row)) ? MARK_LIFT : 0
    const speech =
      bubble(seatX + 8, y - 11 - lift - (back.length ? BEHIND : 0), thought(speaker), INK[mood], mood === 'running') +
      label(x + 8, y + 19, speaker === last ? text : speaker.description, '#fff', '#222', MOODS[mood].hex)
    actors += walk ? after(walk.seconds, speech) : speech
  }

  // A walk from one half to the other is drawn in both, each showing its part.
  // It ends in the villager's seat, where it stays until the next redraw.
  for (const [row, walk] of walking) if (isCrossing(walk, top - 17, top + 224)) actors += stand(row, walk.path.at(-1)!, walk)

  // Only the frames this half shows are sent.
  const folk = !hasStrollers ? [] : part === 0 ? [0, 1, 2] : [3]
  const animals = part === 0 ? (['cat'] as const) : (['dog', 'hen'] as const)
  const defs =
    rings +
    defineMarks(used) +
    (tags && QUIET_TAG) +
    [...workers].map(i => define(`w${i}`, steps(WORKERS[i]!)) + march(`w${i}`)).join('') +
    folk.map(i => define(`f${i}-left`, steps(FOLK[i]!.left)) + define(`f${i}-right`, steps(FOLK[i]!.right))).join('') +
    animals.map(name => define(name, ANIMALS[name])).join('')
  const signs = SIGNS.filter(([, y]) => isHere(y))
    .map(([x, y, zone]) => sign(x, y, zone, counts.get(zone) ?? 0, lang))
    .join('')
  const scene = (part === 0 ? NORTH + northLife() : SOUTH + southLife()) + (hasStrollers ? STROLLS[part]!() : '') + effects + signs + actors + tags

  return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="448" viewBox="0 ${top} 320 224" shape-rendering="crispEdges"><defs>${defs}</defs>${scene}</svg>`
}
