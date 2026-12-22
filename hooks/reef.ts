import type { AgentRow, Lang } from '../types'
import { HOP, blink, burst, rect, rise, tooltip } from './draw'
import { lettering } from './letters'
import { part, portraitOf } from './pets'
import { range } from './pixels'
import { MOODS, THEMES, moodOf, type Mood, type Zone } from './places'
import { BOTTOM, CUT, WIDTH, paintReef } from './reef-art'
import { play, type Half, type Town } from './stage'
import type { Streets } from './walk'
import { WORDS } from './words'

// The "reef" theme: the places under the sea, the Claude pets in diving gear.
// They swim from place to place, by the current in the middle.

const PLACES = THEMES.reef.places

const STREETS: Streets = {
  trunk: 120,
  spots: {
    library: [52, 107],
    workshop: [188, 107],
    square: [120, 141],
    pond: [52, 206],
    mine: [52, 308],
    campfire: [188, 294],
    forge: [120, 383],
  },
  lanes: { library: 107, workshop: 107, square: 141, pond: 206, mine: 308, campfire: 294, forge: 383 },
}

const SIGNS: readonly (readonly [number, number, Zone])[] = [
  [52, 40, 'library'],
  [188, 40, 'workshop'],
  [120, 98, 'square'],
  [52, 172, 'pond'],
  [52, 244, 'mine'],
  [188, 181, 'campfire'],
  [120, 343, 'forge'],
]

// --- Signs: driftwood on two ropes ---

function plank(x: number, y: number, zone: Zone, lang: Lang) {
  const { width, path } = lettering(WORDS[lang].places.reef[zone].name)
  const w = width + 10
  const left = Math.round(x - w / 2)
  const svg =
    part('#e9d9a8', [left + 4, y - 4, 1, 4], [left + w - 5, y - 4, 1, 4]) +
    part('#3b2118', [left - 1, y, w + 2, 11], [left, y - 1, w, 13]) +
    part('#8b5232', [left, y, w, 11]) +
    part('#c98a55', [left, y, w, 1]) +
    part('#6b3f28', [left, y + 10, w, 1]) +
    part('#3b2118', [left + 1, y + 5, 1, 1], [left + w - 2, y + 5, 1, 1]) +
    `<path fill="${PLACES[zone].color}" transform="translate(${left + 5} ${y + 3})" d="${path}"/>`

  return { svg, end: left + w }
}

// Painted the first time it is asked for: only who dives pays for it.
let sea: [string, string] | undefined
const towns = new Map<Lang, Town>()

function townIn(lang: Lang): Town {
  const known = towns.get(lang)
  if (known) return known
  sea ??= paintReef()
  const planks = SIGNS.map(([x, y, zone]) => ({ zone, half: y < CUT ? 0 : 1, ...plank(x, y, zone, lang) }))
  const of = (half: Half) =>
    sea![half] +
    planks
      .filter(one => one.half === half)
      .map(one => one.svg)
      .join('')
  const town = { scenery: [of(0), of(1)] as const, ends: new Map(planks.map(({ zone, end }) => [zone, end])) }
  towns.set(lang, town)

  return town
}

// --- What moves ---

const slide = (values: string, seconds: number, begin = 0) =>
  `<animateTransform attributeName="transform" type="translate" values="${values}" dur="${seconds}s"${begin ? ` begin="${begin}s"` : ''} repeatCount="indefinite"/>`

const airBubble = (x: number, y: number, size: number, climb: number, seconds: number, begin: number) =>
  `<g opacity=".85">${rect(x, y, size, size, '#c9f6ff')}${rect(x, y, 1, 1, '#fff')}${slide(`0 0;2 ${-climb / 2};0 ${-climb}`, seconds, -begin)}</g>`

function school(
  y: number,
  light: string,
  dark: string,
  count: number,
  isLeftward: boolean,
  seconds: number,
  begin: number,
) {
  const one =
    part(light, [2, 0, 6, 4], [0, 1, 2, 2], [8, 1, 1, 2]) +
    part(dark, [-2, 0, 2, 1], [-2, 3, 2, 1], [4, 0, 1, 4]) +
    part('#0a1a30', [7, 1, 1, 1])
  const fish = range(0, count, 1)
    .map(i => `<g transform="translate(${i * 13} ${[0, 6, -4][i % 3]})${isLeftward ? ' scale(-1 1)' : ''}">${one}</g>`)
    .join('')
  const [from, to] = isLeftward ? [WIDTH + 30, -50] : [-50, WIDTH + 30]

  return `<g>${fish}${slide(`${from} ${y};${to} ${y}`, seconds, -begin)}</g>`
}

const ray = (x: number, width: number, seconds: number) =>
  `<path d="M${x} 15h${width}l-34 150h-${width + 14}z" fill="#fff" opacity=".07"><animate attributeName="opacity" values=".04;.11;.04" dur="${seconds}s" repeatCount="indefinite"/></path>`

// The current: bubbles all the way up, each climbing part of it.
const CURRENT = range(0, 14, 1).map(i => ({ x: 112 + ((i * 7) % 16), y: 150 + ((i * 53) % 240), i }))
const current = (half: Half) =>
  CURRENT.filter(({ y }) => (half === 0 ? y - 130 < CUT : y > CUT))
    .map(({ x, y, i }) => airBubble(x, y, i % 3 ? 2 : 3, 130, 3 + (i % 3) * 0.6, i * 0.7))
    .join('')

const angler =
  '<g>' +
  part('#22305c', [140, 346, 12, 8], [152, 349, 4, 3]) +
  part('#e9fbff', [142, 349, 2, 2], [140, 352, 6, 1]) +
  part('#6f86c9', [138, 341, 1, 4]) +
  part('#fff27a', [136, 340, 3, 3]) +
  `${slide('16 -2;20 -4;16 -2', 3)}</g>`

const under = (half: Half) =>
  half === 0
    ? ray(20, 18, 4) + ray(78, 24, 5) + ray(200, 20, 6) + current(0) + school(30, '#ffd23f', '#ff8a3d', 3, false, 10, 3)
    : current(1) +
      school(170, '#ff8fb1', '#d94f86', 2, true, 12, 5) +
      school(338, '#7fd6ff', '#3f86c9', 2, false, 14, 9) +
      [
        [20, 350],
        [43, 362],
        [222, 348],
        [199, 364],
      ]
        .map(([x, y], i) => airBubble(x!, y!, 3, 30, 1.8, i * 0.4))
        .join('') +
      angler

const BUSY: Partial<Record<Zone, () => string>> = {
  // Air from the hold, where someone reads.
  library: () =>
    airBubble(44, 88, 3, 34, 2, 0) + airBubble(58, 90, 2, 34, 1.7, 0.6) + airBubble(70, 88, 2, 34, 2.2, 1.2),
  // Welding on the open side of the submarine.
  workshop: () =>
    [0, 1, 2, 3].map(i => blink(207 + (i % 2) * 5, 84 + (i >> 1) * 4, i % 2 ? '#ffffff' : '#ffe27a', 0.5, i)).join(''),
  mine: () =>
    [
      [18, 283],
      [28, 281],
      [36, 286],
      [48, 313],
    ]
      .map(([x, y], i) => blink(x!, y!, '#fffbe0', 0.9, i))
      .join('') +
    rise(60, 314, 3, '#d7cfa4', 1.8, 0) +
    rise(66, 314, 3, '#b6ad88', 1.8, 0.9),
  square: () => airBubble(100, 146, 3, 26, 1.6, 0) + airBubble(138, 146, 3, 26, 1.8, 0.7),
  forge: () =>
    [
      [18, 350],
      [42, 362],
      [221, 348],
      [198, 364],
    ]
      .map(
        ([x, y], i) => rise(x!, y!, 3, '#ffb347', 1.2, i * 0.3) + rise(x! + 3, y! - 1, 2, '#ff6a3d', 1, 0.5 + i * 0.2),
      )
      .join(''),
}

const party = () =>
  burst(154, 244, 15, '#ffd23f', 1.2, 0) +
  burst(222, 246, 15, '#ff8fb1', 1.2, 0.4) +
  burst(172, 230, 12, '#7ff0dc', 1.2, 0.8) +
  burst(206, 230, 12, '#ffffff', 1.2, 0.2)

// A failed pet lets out a cloud of ink.
const inkCloud = (x: number, y: number) =>
  rise(x + 1, y + 1, 5, '#1a1030', 1.8, 0) +
  rise(x + 7, y - 1, 6, '#2c1d4d', 1.8, 0.5) +
  rise(x + 4, y - 3, 4, '#1a1030', 1.8, 1)

// --- The divers ---

const GEAR = ['helmet', 'snorkel', 'captain', 'starfish', 'periscope', 'shell'] as const
const COLORS = ['#e8b23a', '#ff4fa3', '#3b82f6', '#ff5d73', '#7ff0dc', '#c98bff']
// Every gear in every color before two pets look the same.
const LOOKS = GEAR.length * COLORS.length

function wear(look: number, isOnDuty: boolean) {
  const color = COLORS[(look + Math.floor(look / GEAR.length)) % COLORS.length]!
  const glass = (opacity: number, x: number, y: number, w: number, h: number) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#bff0ff" opacity="${opacity}"/>`
  const gear = {
    helmet: () =>
      glass(0.55, 3, -2, 8, 2) +
      glass(0.22, 2, 0, 10, 6) +
      part(color, [3, -3, 8, 1], [2, -2, 1, 2], [11, -2, 1, 2], [1, 0, 1, 6], [12, 0, 1, 6], [6, -4, 2, 1]) +
      part('#5c4a2a', [1, 6, 12, 1]) +
      part('#ffffff', [4, -2, 2, 1]),
    // Off duty, the mask is pushed up so the eyes show.
    snorkel: () =>
      (isOnDuty
        ? part('#123047', [2, 1, 10, 4]) +
          part('#d8fbff', [3, 2, 4, 2], [8, 2, 3, 2]) +
          part('#160b12', [4, 2, 1, 2], [9, 2, 1, 2])
        : part('#123047', [2, -1, 10, 2]) + part('#d8fbff', [3, -1, 8, 1])) +
      part(color, [0, -4, 1, 7]) +
      part('#ffffff', [0, -4, 1, 2]),
    captain: () =>
      part('#ffffff', [3, -3, 8, 2]) +
      part(color, [2, -1, 10, 1]) +
      part('#0f1f36', [1, 0, 12, 1]) +
      part('#ffd23f', [6, -2, 2, 2]),
    starfish: () => part(color, [8, -3, 1, 1], [6, -2, 5, 1], [7, -1, 3, 1], [7, 0, 1, 1], [9, 0, 1, 1]),
    periscope: () =>
      part('#9fb2c4', [8, -3, 1, 3]) + part('#c9d6e2', [8, -4, 3, 2]) + part(color, [11, -4, 1, 2], [7, -1, 3, 1]),
    shell: () =>
      part('#ffffff', [4, -3, 6, 1], [3, -1, 8, 1]) + part(color, [3, -2, 8, 1], [5, -3, 1, 2], [8, -3, 1, 2]),
  }[GEAR[look % GEAR.length]!]

  return gear()
}

// The glow at a diver's feet by state, and the bubble of those who wait:
// defined once, as everyone stands on one.
const FLOORS =
  (Object.keys(MOODS) as Mood[])
    .map(
      mood =>
        `<g id="floor-${mood}">${part(MOODS[mood].hex, [1, 9, 12, 1])}<g opacity=".35">${part(MOODS[mood].hex, [3, 10, 8, 1])}</g></g>`,
    )
    .join('') +
  '<g id="float"><circle cx="7" cy="4" r="10.5" fill="#bff0ff" fill-opacity=".18" stroke="#d8fbff"/>' +
  `${part('#ffffff', [1, -2, 3, 1], [0, -1, 1, 2])}</g>`

function resident(x: number, y: number, row: AgentRow, id: string, isFresh: boolean, signs: string, lang: Lang) {
  const mood = moodOf(row.status)
  const put = (what: string) => `<use href="#${what}" x="${x}" y="${y}"/>`
  const title = tooltip(row, 'reef', lang)
  if (mood === 'waiting') return `<g>${title}${put(id)}${put('float')}${signs}${slide('0 0;0 -2;0 0', 3)}</g>`
  const move =
    mood === 'running' && row.quietSince === undefined
      ? slide('0 0;0 -1;0 0', 1)
      : isFresh && mood === 'done'
        ? HOP
        : ''

  return `<g>${title}${put(`floor-${mood}`)}<g>${put(id)}${move}</g>${isFresh && mood === 'failed' ? inkCloud(x, y) : ''}${signs}</g>`
}

const WARDROBE = { looks: LOOKS, wear }

export const diver = portraitOf(WARDROBE)

export const reef = play({
  ...WARDROBE,
  theme: 'reef',
  width: WIDTH,
  cut: CUT,
  end: BOTTOM,
  streets: STREETS,
  signs: SIGNS,
  town: townIn,
  resident,
  wake: rise(2, 4, 2, '#c9f6ff', 0.7, 0) + rise(10, 6, 2, '#ffffff', 0.7, 0.35),
  paper: { fill: '#ffffff', ink: '#0a2a44' },
  slate: { fill: '#062338', ink: '#f1fbff' },
  busy: BUSY,
  party,
  defs: FLOORS,
  under,
  over: () => '',
})
