import type { AgentRow, Lang, Theme } from '../types'
import { BEHIND, CROWDED, FONT, STEP, after, crowd, escape, rect, seats, speakerOf, thought } from './draw'
import { MARK_LIFT, defineMarks, families, marks, type Kin } from './family'
import { body, type Wardrobe } from './pets'
import { MOODS, THEMES, isNews, moodOf, zoneOf, type Mood, type Zone } from './places'
import { QUIET_TAG, quietTag } from './quiet'
import { isCrossing, walkway, walks, type Streets, type Walk } from './walk'

// What the themes of Claude pets have in common: who stands where, what they
// say, how they get about. A theme says how things look.

export type Half = 0 | 1

// The scenery of each half with its signs in one language, and where each
// sign ends.
export type Town = { scenery: readonly [string, string]; ends: ReadonlyMap<Zone, number> }

export type Stage = Wardrobe & {
  theme: Theme
  width: number
  /** Where the two drawings part, and where the south one ends. */
  cut: number
  end: number
  streets: Streets
  signs: readonly (readonly [x: number, y: number, zone: Zone])[]
  town: (lang: Lang) => Town
  /** A pet in its place; `signs` are its family's marks. */
  resident: (x: number, y: number, row: AgentRow, id: string, isFresh: boolean, signs: string, lang: Lang) => string
  /** What trails a pet on its way. */
  wake: string
  /** Bubbles and captions; a bubble without `ink` writes in the state's color. */
  paper: { fill: string; ink?: string }
  slate: { fill: string; ink: string }
  busy: Partial<Record<Zone, () => string>>
  party: () => string
  defs: string
  /** What moves behind the pets, and before them. */
  under: (part: Half) => string
  over: (part: Half) => string
}

// The pets of one drawing. Bodies and gear are defined once and put together,
// since a crowd in full would not fit. Tells the id to draw a pet by.
function kennel({ looks, wear }: Stage) {
  const parts = new Map<string, string>()

  return {
    parts,
    call(index: number, mood: Mood, isWalking = false) {
      const look = index % looks
      const isOnDuty = mood === 'running'
      const [skin, gear] = [`b-${mood}${isWalking ? '-walk' : ''}`, `g${look}${isOnDuty ? '' : '-off'}`]
      const id = `p${look}-${mood}${isWalking ? '-walk' : ''}`
      parts.set(skin, body(mood, isWalking))
      parts.set(gear, wear(look, isOnDuty))
      parts.set(id, `<use href="#${skin}"/><use href="#${gear}"/>`)

      return id
    },
  }
}

// Above whatever a pet wears.
const crested = (kin: Kin | undefined, x: number, y: number, used: Set<string>) =>
  marks(kin, [x + 2, y - 8], [x + 13, y - 6], used)

function walker({ wake }: Stage, walk: Walk, row: AgentRow, id: string, signs: string) {
  return (
    walkway(walk, 7, 0) +
    `<set attributeName="display" to="none" begin="${walk.seconds}s" fill="freeze"/>` +
    `${rect(1, 9, 12, 1, MOODS[moodOf(row.status)].hex)}<g><use href="#${id}"/>` +
    '<animateTransform attributeName="transform" type="translate" values="0 0;0 -1" dur=".3s" calcMode="discrete" repeatCount="indefinite"/></g>' +
    `${wake && '<use href="#wake"/>'}${signs}</g>`
  )
}

const clamp = (center: number, width: number, room: number) =>
  Math.min(Math.max(center, width / 2 + 1), room - 1 - width / 2) - width / 2

function bubble({ paper, width: room }: Stage, x: number, y: number, row: AgentRow) {
  const text = thought(row)
  const { hex } = MOODS[moodOf(row.status)]
  const short = text.length > 24 ? `${text.slice(0, 23)}…` : text
  const width = Math.max(9, short.length * 3.4 + 5)
  const left = clamp(x, width, room)

  return (
    rect(left, y, width, 8, hex) +
    rect(left + 0.5, y + 0.5, width - 1, 7, paper.fill) +
    rect(x - 1, y + 8, 2, 1, hex) +
    `<text x="${left + width / 2}" y="${y + 6}" text-anchor="middle" font-size="5.5" ${FONT} fill="${paper.ink ?? hex}">${escape(short)}</text>`
  )
}

function caption({ slate, width: room }: Stage, x: number, y: number, text: string, stripe: string) {
  const short = text.length > 18 ? `${text.slice(0, 17)}…` : text
  const width = short.length * 4.3 + 11
  const left = clamp(x, width, room)

  return (
    rect(left, y, width, 10, slate.fill) +
    rect(left, y, 2, 10, stripe) +
    `<text x="${left + width / 2 + 1}" y="${y + 7.5}" text-anchor="middle" font-size="7" ${FONT} fill="${slate.ink}">${escape(short)}</text>`
  )
}

function badge(color: string, end: number, y: number, count: number) {
  if (!count) return ''
  const x = end - 3
  const text = count > 9 ? '9+' : `${count}`
  const width = text.length * 4 + 4

  return (
    rect(x, y - 4, width, 8, color) +
    `<text x="${x + width / 2}" y="${y + 2.2}" text-anchor="middle" font-size="6" font-weight="bold" ${FONT} fill="#0a0716">${text}</text>`
  )
}

// Two drawings, north and south, as the village: a single Svg element has a
// size limit.
// `now` tells who has just ended.
export const play =
  (stage: Stage) =>
  (rows: readonly AgentRow[], now = 0, lang: Lang = 'en'): [string, string] => {
    const walking = walks(rows, now, stage.streets)
    // As in the village: with a great crowd on the move, what only passes by
    // for show makes room for the agents.
    const fit = (part: Half) => {
      const full = half(stage, rows, part, now, walking, lang)
      if (new TextEncoder().encode(full).length <= CROWDED) return full

      return half({ ...stage, under: () => '' }, rows, part, now, walking, lang)
    }

    return [fit(0), fit(1)]
  }

function half(
  stage: Stage,
  rows: readonly AgentRow[],
  part: Half,
  now: number,
  walking: ReadonlyMap<AgentRow, Walk>,
  lang: Lang,
) {
  const { cut, end, streets, width } = stage
  const town = stage.town(lang)
  const top = part === 0 ? 0 : cut
  const height = part === 0 ? cut : end - cut
  const { places: PLACES } = THEMES[stage.theme]
  const isHere = (y: number) => y >= top && y < top + height
  let actors = ''
  let effects = ''
  let badges = ''
  const pets = kennel(stage)
  const kin = families(rows)
  const used = new Set<string>()
  // Over everyone, so that a crowd does not hide them.
  let tags = ''

  for (const [, y, zone] of stage.signs)
    if (isHere(y)) badges += badge(PLACES[zone].color, town.ends.get(zone)!, y, crowd(rows, zone, lang).here.length)

  for (const zone of Object.keys(streets.spots) as Zone[]) {
    const [x, y] = streets.spots[zone]
    const { here, front, back, last, isBusy, text } = crowd(rows, zone, lang)
    if (!last || !isHere(y)) continue
    if (isBusy) effects += stage.busy[zone]?.() ?? ''
    if (here.some(row => moodOf(row.status) === 'done' && isNews(row, now) && !walking.has(row)))
      effects += stage.party()

    for (const [row, seat] of seats(front, back, [x, y])) {
      const index = rows.indexOf(row)
      const mood = moodOf(row.status)
      const id = pets.call(index, mood)
      const walk = walking.get(row)
      const marked = crested(kin.get(row), seat[0] - 7, seat[1], used)
      const body = stage.resident(seat[0] - 7, seat[1], row, id, isNews(row, now), marked, lang)
      actors += walk ? after(walk.seconds, body) : body
      if (!walk && row.quietSince !== undefined) tags += quietTag(seat[0] + 4, seat[1] + 2)
    }
    // The newest one here speaks for the place, clear of the gear on every
    // head. If all are still on their way, the last one speaks when it arrives.
    const speaker = speakerOf(front, walking) ?? last
    const walk = walking.get(speaker)
    const lift = (back.length ? back : front).some(row => kin.has(row)) ? MARK_LIFT : 0
    const speech =
      bubble(
        stage,
        x + (front.indexOf(speaker) - (front.length - 1) / 2) * STEP,
        y - 14 - lift - (back.length ? BEHIND : 0),
        speaker,
      ) + caption(stage, x, y + 13, speaker === last ? text : speaker.description, MOODS[moodOf(speaker.status)].hex)
    actors += walk ? after(walk.seconds, speech) : speech
  }

  // A walk from one half to the other is drawn in both, each showing its part.
  for (const [row, walk] of walking) {
    if (!isCrossing(walk, top - 10, top + height + 4)) continue
    const index = rows.indexOf(row)
    const mood = moodOf(row.status)
    const id = pets.call(index, mood, true)
    actors += walker(stage, walk, row, id, crested(kin.get(row), 0, 0, used))
  }

  const defs =
    defineMarks(used) +
    (tags && QUIET_TAG) +
    [...pets.parts].map(([id, body]) => `<g id="${id}">${body}</g>`).join('') +
    (walking.size && stage.wake ? `<g id="wake">${stage.wake}</g>` : '') +
    stage.defs

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="${(640 * height) / width}" viewBox="0 ${top} ${width} ${height}" shape-rendering="crispEdges">` +
    `<defs>${defs}</defs>${town.scenery[part]}${stage.under(part)}${effects}${badges}${actors}${tags}${stage.over(part)}</svg>`
  )
}
