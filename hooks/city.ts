import type { AgentRow, Lang } from '../types'
import { BEHIND, FONT, HOP, STEP, after, blink, burst, crowd, cycle, escape, rect, rise, seats, speakerOf, thought, tooltip } from './draw'
import { MARK_LIFT, defineMarks, families, marks, type Kin } from './family'
import { MOODS, THEMES, isNews, moodOf, zoneOf, type Mood, type Zone } from './places'
import { QUIET_TAG, quietTag } from './quiet'
import { WORDS } from './words'
import { isCrossing, walkway, walks, type Streets, type Walk } from './walk'

// The "neon" theme: the same six places as a rainy cyberpunk city, with every
// agent a little Claude pet. All of it is drawn here in code, no assets.

const PLACES = THEMES.neon.places
const WIDTH = 240
// Where the two drawings part, and where the city ends: the south is taller,
// for the Engine Room under it. `THEMES.neon.tall` tells the pane so.
const HALF = 168
const CITY_END = 408
const SHOPS_END = 336
const TOPS = [0, HALF] as const
const HEIGHTS = [HALF, CITY_END - HALF] as const

const CYAN = '#22e6ff'
const PINK = '#ff3ec8'
const GREEN = '#4dfca0'
const VIOLET = '#9b7bff'
const BLUE = '#3aa0ff'
const ORANGE = '#ff8a3d'
const YELLOW = '#ffd84d'
const NIGHT = '#0a0716'
const LAMPS = [CYAN, PINK, GREEN, YELLOW]

// Where the middle pet of each zone stands: its center, and its head's top.
const SPOTS: Record<Zone, readonly [number, number]> = {
  library: [52, 107],
  workshop: [188, 107],
  square: [120, 139],
  pond: [52, 205],
  mine: [52, 309],
  campfire: [188, 294],
  forge: [120, 384],
}

// The avenue is the trunk; the shops' lane is the curb, under their captions.
const STREETS: Streets = {
  trunk: 120,
  spots: SPOTS,
  lanes: { library: 135, workshop: 135, square: 139, pond: 205, mine: 309, campfire: 294, forge: 384 },
}

const SIGNS: readonly (readonly [number, number, Zone])[] = [
  [52, 46, 'library'],
  [188, 46, 'workshop'],
  [120, 98, 'square'],
  [52, 171, 'pond'],
  [52, 236, 'mine'],
  [188, 178, 'campfire'],
  [120, 343, 'forge'],
]

// --- Drawing the city once, when the module loads ---

type Half = 0 | 1
const scenery: [string, string] = ['', '']

// Adds a piece to each half it touches; the half's viewBox trims the rest.
function add(y: number, h: number, svg: string) {
  if (y < HALF) scenery[0] += svg
  if (y + h > HALF) scenery[1] += svg
}

const box = (x: number, y: number, w: number, h: number, fill: string, opacity = 1, inner = '') =>
  add(
    y,
    h,
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${opacity < 1 ? ` opacity="${opacity}"` : ''}${inner ? `>${inner}</rect>` : '/>'}`,
  )

type Block = readonly [x: number, y: number, w: number, h: number]
const trace = (blocks: readonly Block[]) => blocks.map(([x, y, w, h]) => `M${x} ${y}h${w}v${h}h-${w}z`).join('')

// Many blocks of one color as a single path, far smaller than a rect each.
function blocks(all: readonly Block[], fill: string, opacity = 1) {
  for (const half of [0, 1] as const) {
    const here = all.filter(([, y, , h]) => (half === 0 ? y < HALF : y + h > HALF))
    if (here.length) scenery[half] += `<path fill="${fill}"${opacity < 1 ? ` opacity="${opacity}"` : ''} d="${trace(here)}"/>`
  }
}

const edges = (x: number, y: number, w: number, h: number): Block[] => [
  [x, y, w, 1],
  [x, y + h - 1, w, 1],
  [x, y, 1, h],
  [x + w - 1, y, 1, h],
]
const frame = (x: number, y: number, w: number, h: number, fill: string) => blocks(edges(x, y, w, h), fill)

function glow(x: number, y: number, w: number, h: number, fill: string) {
  box(x - 3, y - 3, w + 6, h + 6, fill, 0.08)
  box(x - 1, y - 1, w + 2, h + 2, fill, 0.18)
}

function screen(x: number, y: number, w: number, h: number, fill: string, line: string) {
  box(x, y, w, h, fill)
  frame(x, y, w, h, line)
}

const flicker = (offset: number) => cycle('opacity', offset % 2 ? '1;1;.3;1;.5;1' : '1;.4;1;1;1;.6', 2.4 + (offset % 3) * 0.4)

// The same numbers every time, so the city does not change between redraws.
function dice(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647

    return seed / 2147483647
  }
}

const range = (from: number, to: number, step: number) =>
  Array.from({ length: Math.max(0, Math.ceil((to - from) / step)) }, (_, i) => from + i * step)

function building(x: number, y: number, w: number, h: number, wall: string, trim: string) {
  box(x + 3, y + h, w, 3, '#05030c', 0.6)
  box(x, y, w, h, wall)
  box(x, y, w, 4, '#2b2352')
  box(x, y, w, 1, trim)
  box(x - 1, y + h - 2, w + 2, 2, trim, 0.55)
}

function sky(roll: () => number) {
  ;['#0c0722', '#150a30', '#210d3d', '#300f48', '#431150'].forEach((color, i) => box(0, i * 9, WIDTH, 9, color))
  ;([[6, 12], [8, 18], [10, 22], [13, 24], [17, 24], [20, 22], [24, 20]] as const).forEach(([y, w]) =>
    box(120 - w / 2, y, w, 2, y < 14 ? '#ff6fb5' : '#ff9a5c'),
  )
  const towers: Block[] = []
  const windows: Block[][] = [[], [], []]
  for (let x = 0; x < WIDTH; ) {
    const w = 9 + Math.floor(roll() * 9)
    const h = 14 + Math.floor(roll() * 21)
    towers.push([x, 45 - h, w, h])
    for (const wy of range(47 - h, 44, 3))
      for (const wx of range(x + 1, x + w - 2, 4)) if (roll() < 0.24) windows[Math.floor(roll() * 3)]!.push([wx, wy, 2, 1])
    x += w + 1
  }
  blocks(towers, '#1d1040')
  ;[PINK, VIOLET, CYAN].forEach((color, i) => blocks(windows[i]!, color, 0.8))
}

function streets(roll: () => number) {
  box(0, 45, WIDTH, SHOPS_END - 45, '#0e0a20')
  const tiles: Block[] = []
  for (const y of range(45, SHOPS_END, 8)) for (const x of range(0, WIDTH, 8)) if (roll() < 0.3) tiles.push([x, y, 7, 7])
  blocks(tiles, '#130e2a')

  blocks([[110, 45, 20, SHOPS_END - 45], [0, 134, WIDTH, 30]], '#181335')
  blocks(
    [
      [109, 45, 1, 89], [130, 45, 1, 89], [109, 164, 1, 172], [130, 164, 1, 172],
      [0, 133, 109, 1], [131, 133, 109, 1], [0, 164, 109, 1], [131, 164, 109, 1],
    ],
    VIOLET,
    0.5,
  )
  blocks(
    [
      ...[...range(4, 72, 12), ...range(172, 236, 12)].map(x => [x, 149, 6, 1] as const),
      ...[...range(50, 92, 12), ...range(182, 332, 12)].map(y => [120, y, 1, 6] as const),
    ],
    YELLOW,
    0.7,
  )
  blocks(
    range(0, 5, 1).flatMap(i => [
      [112 + i * 4, 128, 2, 4] as const,
      [112 + i * 4, 166, 2, 5] as const,
      [80, 137 + i * 5, 5, 2] as const,
      [155, 137 + i * 5, 5, 2] as const,
    ]),
    '#cfc8ff',
    0.3,
  )
  // Neon on the wet asphalt.
  blocks([[20, 136, 30, 1], [28, 139, 16, 1], [112, 70, 8, 1]], CYAN, 0.35)
  blocks([[176, 136, 34, 1], [184, 139, 18, 1], [121, 88, 7, 1]], PINK, 0.35)
  blocks([[112, 250, 7, 1], [114, 290, 6, 1]], GREEN, 0.35)
  blocks([[121, 210, 8, 1], [122, 262, 6, 1]], ORANGE, 0.35)
}

function vault(roll: () => number) {
  building(4, 43, 96, 50, '#101a3c', CYAN)
  const bays = [8, 20, 32, 62, 74, 86]
  blocks(bays.map(x => [x, 61, 10, 28]), '#07132b')
  blocks(bays.flatMap(x => edges(x, 61, 10, 28)), '#1f5f86')
  const reads = bays.flatMap(x => range(64, 87, 3).map(y => [x + 2, y, 2 + Math.floor(roll() * 4), 1] as const))
  blocks(reads, CYAN, 0.8)
  for (const x of bays)
    for (const y of range(64, 87, 3))
      if (roll() < 0.35) box(x + 8, y, 1, 1, LAMPS[Math.floor(roll() * 4)]!, 1, flicker(x + y))
  glow(48, 67, 8, 20, CYAN)
  box(47, 65, 10, 28, NIGHT)
  box(48, 67, 8, 26, CYAN, 0.35)
  box(51, 71, 2, 18, '#d8fbff', 0.7)
  box(14, 36, 1, 7, '#6a62a0')
  box(13, 35, 3, 1, PINK, 1, flicker(1))
}

function fabLab() {
  building(140, 43, 96, 50, '#2a1038', PINK)
  screen(144, 61, 36, 28, '#160720', '#7a2a78')
  box(154, 85, 16, 2, PINK)
  box(156, 71, 12, 14, PINK, 0.18)
  frame(158, 72, 8, 8, '#ffb3ec')
  frame(161, 69, 8, 8, PINK)
  screen(206, 61, 26, 28, '#160720', '#7a2a78')
  // The robot arm.
  box(212, 83, 14, 4, '#4a2a66')
  blocks([[214, 71, 3, 12], [214, 69, 10, 3], [222, 72, 2, 5]], ORANGE)
  box(221, 77, 4, 1, '#ffffff')
  glow(187, 67, 14, 20, PINK)
  box(186, 65, 16, 28, NIGHT)
  box(188, 67, 12, 26, PINK, 0.3)
  box(193, 69, 2, 24, '#ffd9f5', 0.6)
  box(216, 31, 8, 12, '#2b2352')
  box(216, 31, 8, 1, PINK)
}

function crossing() {
  box(82, 134, 76, 30, VIOLET, 0.12)
  frame(86, 136, 68, 26, VIOLET)
}

function pool() {
  glow(4, 187, 96, 44, BLUE)
  box(4, 187, 96, 44, '#8fd0ff')
  box(6, 189, 92, 40, '#0b3a78')
  box(8, 191, 88, 36, '#0f56a8')
  ;[[12, 195, 12], [68, 193, 14], [30, 214, 10], [82, 211, 10], [12, 220, 8], [56, 223, 10], [40, 192, 8]].forEach(
    ([x, y, w], i) => box(x!, y!, w!, 1, '#7fe0ff', 1, flicker(i)),
  )
  blocks([[91, 183, 1, 11], [95, 183, 1, 11], [91, 186, 5, 1], [91, 190, 5, 1]], '#cfe9ff')
}

function scanPit() {
  box(4, 252, 96, 82, '#1a2a2c')
  box(7, 255, 90, 76, '#0b1c1a')
  screen(12, 259, 80, 40, '#04100d', '#1c7a52')
  blocks([...range(22, 90, 10).map(x => [x, 260, 1, 38] as const), ...range(268, 298, 9).map(y => [13, y, 78, 1] as const)], GREEN, 0.15)
  ;([
    [18, 277, 21, CYAN], [24, 283, 15, CYAN], [32, 269, 29, GREEN], [38, 279, 19, GREEN],
    [62, 273, 25, PINK], [68, 285, 13, PINK], [77, 267, 31, CYAN], [83, 281, 17, CYAN],
  ] as const).forEach(([x, y, h, color]) => {
    box(x, y, 4, h, color, 0.75)
    box(x, y, 1, h, '#ffffff', 0.4)
  })
}

function chargeBar(roll: () => number) {
  building(140, 175, 96, 70, '#33170f', ORANGE)
  box(144, 194, 88, 33, '#180a08')
  for (const x of range(148, 230, 7)) {
    box(x, 197, 3, 7, [CYAN, PINK, GREEN, YELLOW, ORANGE][Math.floor(roll() * 5)]!, 0.8)
    box(x + 1, 195, 1, 2, '#cfc8ff', 0.6)
  }
  blocks([[146, 204, 84, 1], [146, 217, 84, 1]], '#7a4326')
  // Bowls, steaming.
  const bowls = [152, 166, 204, 218]
  blocks(bowls.map(x => [x, 210, 6, 3]), '#e8e0ff')
  blocks(bowls.map(x => [x - 1, 209, 8, 1]), '#ff6b6b')
  bowls.forEach((x, i) => box(x + 2, 206, 1, 2, '#ffffff', 1, flicker(i)))
  glow(180, 206, 16, 11, PINK)
  screen(180, 206, 16, 11, NIGHT, PINK)
  blocks([[183, 211, 10, 2], [185, 213, 6, 1]], PINK)
  blocks([[186, 208, 1, 2], [189, 208, 1, 2]], YELLOW)
  box(140, 227, 96, 8, '#8a4526')
  box(140, 227, 96, 2, ORANGE)
  box(140, 235, 96, 10, '#4a2215')
  blocks(range(144, 234, 12).map(x => [x, 237, 8, 6]), '#3a190f')
  const stools = [150, 174, 202, 226]
  blocks(stools.map(x => [x - 4, 249, 8, 2]), '#c23b6a')
  blocks(stools.flatMap(x => [[x - 1, 251, 2, 5], [x - 3, 256, 6, 1]] as const), '#6a62a0')
  // The charging post, its cables open to both sides.
  box(184, 262, 8, 26, '#2b2352')
  box(184, 262, 8, 1, ORANGE)
  box(186, 265, 4, 7, NIGHT)
  blocks([[187, 266, 2, 2], [186, 268, 2, 3]], YELLOW)
  blocks([[164, 283, 20, 1], [164, 283, 1, 5], [192, 283, 20, 1], [211, 283, 1, 5]], GREEN, 0.6)
}

function trimmings(roll: () => number) {
  for (const x of [142, 164, 204, 222]) {
    box(x, 329, 14, 5, '#2b2352')
    box(x, 329, 14, 1, VIOLET)
    ;[5, 7, 4, 6].forEach((h, i) => box(x + 2 + i * 3, 329 - h, 2, h, roll() < 0.5 ? GREEN : '#1f9c74'))
  }
  for (const [x, y] of [[106, 58], [133, 58], [106, 206], [133, 262]] as const) {
    box(x - 2, y, 5, 2, '#e9fbff')
    box(x, y + 2, 1, 14, '#6a62a0')
    box(x - 5, y + 15, 11, 2, CYAN, 0.18)
  }
}

const TURBINES = [27, 213]
const TURBINE_Y = 375

// A round of pixels, as rows of a disc.
const disc = (x: number, y: number, radius: number) =>
  range(-radius, radius + 1, 1).map((dy): Block => {
    const half = Math.round(Math.sqrt(radius * radius - dy * dy))

    return [x - half, y + dy, half * 2 + 1, 1]
  })

// Blades straight or slanted: a turbine turns by going from one to the other.
const blades = (x: number, y: number, isSlanted: boolean): Block[] =>
  range(2, 11, 1).flatMap(i =>
    (isSlanted ? [[-1, -1], [1, -1], [-1, 1], [1, 1]] : [[0, -1], [0, 1], [-1, 0], [1, 0]]).map(([dx, dy]): Block => {
      const reach = isSlanted ? Math.round(i * 0.72) : i

      return [x + dx! * reach - 1, y + dy! * reach - 1, 3, 3]
    }),
  )

function engineRoom(roll: () => number) {
  box(0, SHOPS_END, WIDTH, CITY_END - SHOPS_END, '#0e0a20')
  box(2, 339, 236, 66, '#1b1c33')
  box(2, 339, 236, 3, '#34375c')
  box(2, 339, 236, 1, YELLOW)
  blocks(range(6, 234, 12).map(x => [x, 344, 1, 46]), '#24264a')
  box(2, 391, 236, 14, '#141428')
  // Warning stripes along the floor's edge.
  blocks(range(4, 234, 8).map(x => [x, 391, 4, 2]), YELLOW, 0.7)
  // Pipes from each turbine, under the terminals, to the middle.
  blocks([[40, 382, 34, 3], [166, 382, 34, 3], [71, 382, 3, 9], [166, 382, 3, 9]], '#5a5f92')
  blocks([[40, 382, 34, 1], [166, 382, 34, 1]], '#8c92c9')
  for (const x of TURBINES) {
    blocks(disc(x, TURBINE_Y, 17), YELLOW, 0.15)
    blocks(disc(x, TURBINE_Y, 15), '#5a5f92')
    blocks(disc(x, TURBINE_Y, 13), '#0b0c1a')
    blocks(blades(x, TURBINE_Y, false), '#8c92c9')
    blocks(disc(x, TURBINE_Y, 3), YELLOW)
  }
  for (const x of [47, 169]) {
    screen(x, 358, 24, 20, '#04100d', GREEN)
    blocks(range(361, 373, 3).map(y => [x + 3, y, 5 + Math.floor(roll() * 12), 1]), GREEN, 0.8)
  }
}

// Five by five letters: a pane loads no web font, so the signs carry their own.
const LETTERS: Record<string, string> = {
  A: '01110 10001 11111 10001 10001',
  B: '11110 10001 11110 10001 11110',
  C: '01111 10000 10000 10000 01111',
  D: '11110 10001 10001 10001 11110',
  E: '11111 10000 11110 10000 11111',
  F: '11111 10000 11110 10000 10000',
  G: '01111 10000 10011 10001 01111',
  H: '10001 10001 11111 10001 10001',
  I: '111 010 010 010 111',
  J: '00111 00010 00010 10010 01100',
  L: '10000 10000 10000 10000 11111',
  M: '10001 11011 10101 10001 10001',
  N: '10001 11001 10101 10011 10001',
  O: '01110 10001 10001 10001 01110',
  P: '11110 10001 11110 10000 10000',
  R: '11110 10001 11110 10010 10001',
  S: '01111 10000 01110 00001 11110',
  T: '11111 00100 00100 00100 00100',
  U: '10001 10001 10001 10001 01110',
  V: '10001 10001 10001 01010 00100',
  Y: '10001 01010 00100 00100 00100',
  ' ': '00',
}

export const hasLetters = (text: string) => [...text.toUpperCase()].every(letter => letter in LETTERS)

function lettering(text: string) {
  const dots: Block[] = []
  let x = 0
  for (const letter of text.toUpperCase()) {
    const lines = (LETTERS[letter] ?? LETTERS[' ']!).split(' ')
    // A blank has no line to split; it only takes room.
    const lit = letter === ' ' ? [] : lines
    lit.forEach((line, y) => [...line].forEach((dot, i) => dot === '1' && dots.push([x + i, y, 1, 1])))
    x += (letter === ' ' ? 2 : lines[0]!.length) + 1
  }

  return { width: x - 1, path: trace(dots) }
}

// A neon sign; its count is drawn later, as agents come and go. Tells where
// the sign ends.
function board(x: number, y: number, zone: Zone, offset: number, lang: Lang) {
  const { color } = PLACES[zone]
  const { name } = WORDS[lang].places.neon[zone]
  const { width, path } = lettering(name)
  const w = width + 8
  const left = Math.round(x - w / 2)
  glow(left, y, w, 11, color)
  screen(left, y, w, 11, NIGHT, color)
  // A sign only dips, so it can always be read.
  const hum = cycle('opacity', '1;1;1;1;1;1;.7;1;.7;1', 2.4 + (offset % 3) * 0.4)
  add(y, 11, `<path fill="${color}" transform="translate(${left + 4} ${y + 3})" d="${path}">${hum}</path>`)

  return left + w
}

const roll = dice(7)
sky(roll)
streets(roll)
vault(roll)
fabLab()
crossing()
pool()
scanPit()
chargeBar(roll)
trimmings(roll)
engineRoom(roll)

// The city with its signs in one language, built the first time it is asked.
type Town = { scenery: readonly [string, string]; ends: ReadonlyMap<Zone, number> }
const bare = [...scenery] as const
const towns = new Map<Lang, Town>()

function townIn(lang: Lang): Town {
  const known = towns.get(lang)
  if (known) return known
  scenery[0] = bare[0]
  scenery[1] = bare[1]
  const ends = new Map(SIGNS.map(([x, y, zone], i) => [zone, board(x, y, zone, i, lang)] as const))
  const town: Town = { scenery: [...scenery], ends }
  towns.set(lang, town)

  return town
}

// --- What moves ---

const slide = (from: string, to: string, seconds: number) =>
  `<animateTransform attributeName="transform" type="translate" values="${from};${to}" dur="${seconds}s" repeatCount="indefinite"/>`

const flyer = (y: number, tail: string, isLeftward: boolean, seconds: number) =>
  `<g>${rect(0, y, 7, 2, '#4a4280')}${rect(isLeftward ? 0 : 6, y, 1, 1, '#fff')}${rect(isLeftward ? 7 : -8, y + 1, 8, 1, tail)}` +
  `${isLeftward ? slide(`${WIDTH + 8} 0`, '-16 0', seconds) : slide('-8 0', `${WIDTH + 8} 0`, seconds)}</g>`

const car = (y: number, color: string, isLeftward: boolean, seconds: number) => {
  const nose = isLeftward ? 0 : 15

  return (
    `<g>${rect(0, y, 16, 5, color)}${rect(3, y - 2, 10, 2, '#0a2a3a')}${rect(5, y - 2, 3, 1, CYAN)}` +
    rect(nose, y + 1, 1, 2, '#fff7c9') +
    rect(15 - nose, y + 1, 1, 2, '#ff3b5c') +
    rect(2, y + 4, 3, 2, '#05030c') +
    rect(11, y + 4, 3, 2, '#05030c') +
    `${isLeftward ? slide(`${WIDTH} 0`, '-18 0', seconds) : slide('-18 0', `${WIDTH} 0`, seconds)}</g>`
  )
}

// One sheet of drops, repeated and slid by its own height so it never ends.
const SHEET = 84
const drops = dice(11)
const SHEET_PATH = trace(
  Array.from({ length: 13 }, () => [Math.floor(drops() * WIDTH), Math.floor(drops() * (SHEET - 5)), 1, 5] as const),
)
const rain = (part: Half) =>
  `<g opacity=".2">${range(-1, Math.ceil(HEIGHTS[part] / SHEET), 1).map(i => `<use href="#rain" y="${TOPS[part] + i * SHEET}"/>`).join('')}${slide('0 0', `0 ${SHEET}`, 0.8)}</g>`

// Each busy place shows it; empty places stay still.
const BUSY: Partial<Record<Zone, () => string>> = {
  library: () => rise(24, 58, 2, CYAN, 2, 0) + rise(66, 58, 2, '#d8fbff', 2, 0.7) + rise(82, 58, 2, CYAN, 2, 1.3),
  workshop: () => [0, 1, 2, 3].map(i => blink(219 + (i % 2) * 5, 79 + (i >> 1) * 3, YELLOW, 0.6, i)).join(''),
  mine: () =>
    `<g>${rect(12, 261, 80, 1, '#d6ffe9')}<rect x="12" y="262" width="80" height="3" fill="${GREEN}" opacity=".25"/>` +
    '<animateTransform attributeName="transform" type="translate" values="0 0;0 33;0 0" dur="2.4s" repeatCount="indefinite"/></g>',
  forge: () =>
    TURBINES.map(
      x =>
        `<path fill="#0b0c1a" d="${trace(disc(x, TURBINE_Y, 13))}"/>` +
        [false, true]
          .map(isSlanted => `<path fill="#c9cdf5" d="${trace(blades(x, TURBINE_Y, isSlanted))}">${cycle('opacity', isSlanted ? '0;1' : '1;0', 0.24)}</path>`)
          .join('') +
        `<path fill="${YELLOW}" d="${trace(disc(x, TURBINE_Y, 3))}"/>`,
    ).join('') +
    [50, 172].map(x => rect(x, 373, 2, 2, '#d6ffe9', cycle('x', range(0, 6, 1).map(i => x + i * 3).join(';'), 1.2))).join(''),
  square: () => edges(86, 136, 68, 26).map(([x, y, w, h]) => rect(x, y, w, h, '#e6dcff', cycle('opacity', '1;0', 0.8))).join(''),
}

// Fireworks in front of the Charge Bar.
const fireworks = () =>
  burst(154, 262, 15, PINK, 1.2, 0) +
  burst(222, 264, 15, CYAN, 1.2, 0.4) +
  burst(176, 252, 12, YELLOW, 1.2, 0.8) +
  burst(204, 250, 12, GREEN, 1.2, 0.2)

// A failed pet shorts out: sparks at its sides, smoke from its head.
const shortCircuit = (x: number, y: number) =>
  rise(x + 4, y - 2, 3, '#8f8ab8', 1.6, 0) +
  rise(x + 8, y - 1, 2, '#6a62a0', 1.6, 0.6) +
  blink(x - 2, y + 1, YELLOW, 0.4, 0) +
  blink(x + 14, y + 5, YELLOW, 0.4, 1) +
  blink(x + 13, y - 1, '#ffffff', 0.4, 2) +
  blink(x - 1, y + 6, '#ffffff', 0.4, 3)

// --- The pets ---

const GEAR = ['visor', 'phones', 'helmet', 'mohawk', 'antenna', 'cap'] as const
const GEAR_COLORS = [CYAN, PINK, YELLOW, GREEN, ORANGE, VIOLET]
// Every gear in every color before two pets look the same.
const LOOKS = GEAR.length * GEAR_COLORS.length
const EYES: Record<Mood, readonly Block[]> = {
  running: [[4, 2, 1, 2], [9, 2, 1, 2]],
  waiting: [[3, 3, 2, 1], [9, 3, 2, 1]],
  done: [[3, 3, 1, 1], [4, 2, 1, 1], [5, 3, 1, 1], [8, 3, 1, 1], [9, 2, 1, 1], [10, 3, 1, 1]],
  failed: [3, 8].flatMap(x => [[x, 2, 1, 1], [x + 2, 2, 1, 1], [x + 1, 3, 1, 1], [x, 4, 1, 1], [x + 2, 4, 1, 1]] as const),
}

// 14 wide and 9 tall, feet at the bottom; gear rises above its zero line.
function pet(look: number, mood: Mood, isWalking = false) {
  const [skin, shade] = mood === 'failed' ? ['#a0525a', '#7a3a46'] : ['#d97757', '#b85c3f']
  const part = (fill: string, ...all: Block[]) => `<path fill="${fill}" d="${trace(all)}"/>`
  const gear = GEAR[look % GEAR.length]!
  const color = GEAR_COLORS[(look + Math.floor(look / GEAR.length)) % GEAR_COLORS.length]!
  const wear = {
    // Off duty, the visor is pushed up so the eyes show.
    visor: () => {
      const y = mood === 'running' ? 2 : -1

      return part('#0a2a3a', [2, y, 10, 2]) + part(color, [3, y, 8, 1]) + part('#ffffff', [9, y, 2, 1])
    },
    phones: () => part(color, [3, -1, 8, 1], [1, 0, 1, 3], [12, 0, 1, 3], [2, -1, 1, 1], [11, -1, 1, 1]),
    helmet: () => part(color, [3, -2, 8, 1], [2, -1, 10, 1]) + part('#8a6a1e', [1, 0, 12, 1]) + part('#ffffff', [6, -2, 2, 1]),
    mohawk: () => part(color, [4, -1, 6, 1], [5, -2, 1, 1], [7, -2, 1, 1], [9, -2, 1, 1]),
    antenna: () => part('#8f8ab8', [9, -3, 1, 3]) + part(color, [9, -4, 1, 1]),
    cap: () => part(color, [3, -2, 7, 1], [2, -1, 9, 1]) + part('#4a3a90', [2, 0, 12, 1]),
  }[gear]

  return (
    part(skin, [2, 0, 10, 6], [0, 3, 2, 2], [12, 3, 2, 2]) +
    part(shade, [2, 6, 10, 1], ...[3, 5, 8, 10].map((x): Block => [x, 7, 1, isWalking ? 1 : 2])) +
    // On the way, two feet are down and two are up, by turns.
    (isWalking ? stride(shade, [3, 8], '1;0') + stride(shade, [5, 10], '0;1') : '') +
    part('#160b12', ...EYES[mood]) +
    wear()
  )
}

const stride = (fill: string, feet: readonly number[], turns: string) =>
  `<path fill="${fill}" d="${trace(feet.map(x => [x, 8, 1, 1] as const))}">${cycle('opacity', turns, 0.3)}</path>`

const petId = (index: number, mood: Mood) => `p${index % LOOKS}-${mood}`

// The pet on its own, for the agent's card.
export const portrait = (row: AgentRow, index: number) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="42" height="39" viewBox="0 -4 14 13" shape-rendering="crispEdges">${pet(Math.max(index, 0) % LOOKS, moodOf(row.status))}</svg>`

// Above whatever a pet wears.
const crested = (kin: Kin | undefined, x: number, y: number, used: Set<string>) =>
  marks(kin, [x + 2, y - 8], [x + 13, y - 6], used)

function resident(x: number, y: number, row: AgentRow, id: string, isFresh: boolean, signs: string, lang: Lang) {
  const mood = moodOf(row.status)
  const { hex } = MOODS[mood]
  // The pool's guests ride a float; the rest stand in a glow of their state.
  const floor =
    mood === 'waiting'
      ? rect(x - 1, y + 7, 16, 4, PINK) + rect(x + 3, y + 7, 3, 4, '#ffe3f7') + rect(x + 9, y + 7, 3, 4, '#ffe3f7')
      : rect(x + 1, y + 9, 12, 1, hex) + `<rect x="${x + 3}" y="${y + 10}" width="8" height="1" fill="${hex}" opacity=".3"/>`
  const bob =
    mood === 'running' && row.quietSince === undefined
      ? '<animateTransform attributeName="transform" type="translate" values="0 0;0 -1" dur=".8s" calcMode="discrete" repeatCount="indefinite"/>'
      : isFresh && mood === 'done'
        ? HOP
        : ''
  const body = `<g><use href="#${id}" x="${x}" y="${y}"/>${bob}</g>${isFresh && mood === 'failed' ? shortCircuit(x, y) : ''}`

  // The float hides the legs.
  return `<g>${tooltip(row, 'neon', lang)}${mood === 'waiting' ? body + floor : floor + body}${signs}</g>`
}

function walker(walk: Walk, row: AgentRow, id: string, signs: string) {
  return (
    walkway(walk, 7, 0) +
    `<set attributeName="display" to="none" begin="${walk.seconds}s" fill="freeze"/>` +
    `${rect(1, 9, 12, 1, MOODS[moodOf(row.status)].hex)}<g><use href="#${id}"/>` +
    '<animateTransform attributeName="transform" type="translate" values="0 0;0 -1" dur=".3s" calcMode="discrete" repeatCount="indefinite"/></g>' +
    `${signs}</g>`
  )
}

const clamp = (center: number, width: number) =>
  Math.min(Math.max(center, width / 2 + 1), WIDTH - 1 - width / 2) - width / 2

function bubble(x: number, y: number, row: AgentRow) {
  const text = thought(row)
  const { hex } = MOODS[moodOf(row.status)]
  const short = text.length > 24 ? `${text.slice(0, 23)}…` : text
  const width = Math.max(9, short.length * 3.4 + 5)
  const left = clamp(x, width)

  return (
    rect(left, y, width, 8, hex) +
    rect(left + 0.5, y + 0.5, width - 1, 7, NIGHT) +
    rect(x - 1, y + 8, 2, 1, hex) +
    `<text x="${left + width / 2}" y="${y + 6}" text-anchor="middle" font-size="5.5" ${FONT} fill="${hex}">${escape(short)}</text>`
  )
}

function caption(x: number, y: number, text: string, stripe: string) {
  const short = text.length > 18 ? `${text.slice(0, 17)}…` : text
  const width = short.length * 4.3 + 11
  const left = clamp(x, width)

  return (
    rect(left, y, width, 10, '#1a1436') +
    rect(left, y, 2, 10, stripe) +
    `<text x="${left + width / 2 + 1}" y="${y + 7.5}" text-anchor="middle" font-size="7" ${FONT} fill="#f1efff">${escape(short)}</text>`
  )
}

function badge(end: number, y: number, zone: Zone, count: number) {
  if (!count) return ''
  const x = end - 3
  const text = count > 9 ? '9+' : `${count}`
  const width = text.length * 4 + 4

  return (
    rect(x, y - 4, width, 8, PLACES[zone].color) +
    `<text x="${x + width / 2}" y="${y + 2.2}" text-anchor="middle" font-size="6" font-weight="bold" ${FONT} fill="${NIGHT}">${text}</text>`
  )
}

// Two drawings, north and south, as the village: a single Svg element has a
// size limit.
// `now` tells who has just ended.
export function city(rows: readonly AgentRow[], now = 0, lang: Lang = 'en'): [string, string] {
  const walking = walks(rows, now, STREETS)

  return [half(rows, 0, now, walking, lang), half(rows, 1, now, walking, lang)]
}

function half(rows: readonly AgentRow[], part: Half, now: number, walking: ReadonlyMap<AgentRow, Walk>, lang: Lang) {
  const town = townIn(lang)
  const top = TOPS[part]
  const height = HEIGHTS[part]
  const isHere = (y: number) => y >= top && y < top + height
  let actors = ''
  let effects = ''
  let badges = ''
  const pets = new Map<string, string>()
  const kin = families(rows)
  const used = new Set<string>()
  // Over everyone, so that a crowd does not hide them.
  let tags = ''

  for (const [, y, zone] of SIGNS) if (isHere(y)) badges += badge(town.ends.get(zone)!, y, zone, crowd(rows, zone, lang).here.length)

  for (const zone of Object.keys(SPOTS) as Zone[]) {
    const [x, y] = SPOTS[zone]
    const { here, front, back, last, isBusy, text } = crowd(rows, zone, lang)
    if (!last || !isHere(y)) continue
    if (isBusy) effects += BUSY[zone]?.() ?? ''
    if (here.some(row => moodOf(row.status) === 'done' && isNews(row, now) && !walking.has(row))) effects += fireworks()

    for (const [row, seat] of seats(front, back, [x, y])) {
      const index = rows.indexOf(row)
      const mood = moodOf(row.status)
      const id = petId(index, mood)
      const walk = walking.get(row)
      pets.set(id, pet(index % LOOKS, mood))
      const marked = crested(kin.get(row), seat[0] - 7, seat[1], used)
      const body = resident(seat[0] - 7, seat[1], row, id, isNews(row, now), marked, lang)
      actors += walk ? after(walk.seconds, body) : body
      if (!walk && row.quietSince !== undefined) tags += quietTag(seat[0] + 4, seat[1] + 2)
    }
    // The newest one here speaks for the place, clear of the gear on every
    // head. If all are still on their way, the last one speaks when it arrives.
    const speaker = speakerOf(front, walking) ?? last
    const walk = walking.get(speaker)
    const lift = (back.length ? back : front).some(row => kin.has(row)) ? MARK_LIFT : 0
    const speech =
      bubble(x + (front.indexOf(speaker) - (front.length - 1) / 2) * STEP, y - 14 - lift - (back.length ? BEHIND : 0), speaker) +
      caption(x, y + 13, speaker === last ? text : speaker.description, MOODS[moodOf(speaker.status)].hex)
    actors += walk ? after(walk.seconds, speech) : speech
  }

  // A walk from one half to the other is drawn in both, each showing its part.
  for (const [row, walk] of walking) {
    if (!isCrossing(walk, top - 10, top + height + 4)) continue
    const index = rows.indexOf(row)
    const mood = moodOf(row.status)
    const id = `${petId(index, mood)}-walk`
    pets.set(id, pet(index % LOOKS, mood, true))
    actors += walker(walk, row, id, crested(kin.get(row), 0, 0, used))
  }

  const defs =
    defineMarks(used) +
    (tags && QUIET_TAG) +
    [...pets].map(([id, body]) => `<g id="${id}">${body}</g>`).join('') + `<path id="rain" fill="#9fb4ff" d="${SHEET_PATH}"/>`
  const traffic =
    part === 0
      ? flyer(9, PINK, false, 7) + flyer(17, CYAN, true, 9) + car(140, '#c22a86', true, 6) + car(155, '#5b3fd6', false, 7)
      : ''

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="${(640 * height) / WIDTH}" viewBox="0 ${top} ${WIDTH} ${height}" shape-rendering="crispEdges">` +
    `<defs>${defs}</defs>${town.scenery[part]}${traffic}${effects}${badges}${actors}${tags}${rain(part)}</svg>`
  )
}
