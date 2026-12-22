import type { AgentRow, Lang } from '../types'
import { WORDS } from './words'

// Who sent whom. An agent that sent others wears a crown, and each one it sent
// carries a pennant, both in the family's color. An agent can have both, each
// in its own color.

// None is a state's color, so a mark is not taken for one. Their names are in
// `words.ts`, in the same order.
const TEAMS = [
  '#ff4fa3', // pink
  '#3b82f6', // blue
  '#a855f7', // purple
  '#14b8a6', // teal
  '#f97316', // orange
  '#ffffff', // white
] as const

// Each a place in TEAMS: the team it leads, and the one it is in.
export type Kin = { leads?: number; isIn?: number }

// Colors go by the order the families appear in the stored roster. A child
// keeps its pennant when its parent is no longer listed.
export function families(rows: readonly AgentRow[]): ReadonlyMap<AgentRow, Kin> {
  const parents = [...new Set(rows.flatMap(row => row.parentId ?? []))]
  const teamOf = (id: string | undefined) => {
    const i = id === undefined ? -1 : parents.indexOf(id)

    return i < 0 ? undefined : i % TEAMS.length
  }

  return new Map(
    rows.flatMap(row => {
      const kin = { leads: teamOf(row.id), isIn: teamOf(row.parentId) }

      return kin.leads === undefined && kin.isIn === undefined ? [] : [[row, kin] as const]
    }),
  )
}

const INK = '#2a1420'
// Light enough for a dark pane, dark enough for a light one.
const POLE = '#8d7f8a'
const crown = (color: string) =>
  `<path fill="${INK}" d="M-1 -1h3v2h1v-2h3v2h1v-2h3v6h-11z"/><path fill="${color}" d="M0 0h1v1h1v1h1v-1h1v-1h1v1h1v1h1v-1h1v-1h1v4h-9z"/>`
const pennant = (color: string) =>
  `<path fill="${INK}" d="M1 -1h2v1h2v1h2v3h-2v1h-2v1h-2z"/><path fill="${color}" d="M1 0h2v1h2v1h1v1h-1v1h-2v1h-2z"/><path fill="${POLE}" d="M0 -1h1v11h-1z"/>`

// How far a mark rises over what it is put on, for a bubble to clear it.
export const MARK_LIFT = 7

// The marks of one agent on the map: the crown at the first point, the pennant
// at the second. `used` gathers what the drawing must define.
export function marks(kin: Kin | undefined, [cx, cy]: readonly [number, number], [px, py]: readonly [number, number], used: Set<string>) {
  const put = (id: string, x: number, y: number) => {
    used.add(id)

    return `<use href="#${id}" x="${x}" y="${y}"/>`
  }

  return (
    (kin?.leads === undefined ? '' : put(`crown${kin.leads}`, cx, cy)) +
    (kin?.isIn === undefined ? '' : put(`flag${kin.isIn}`, px, py))
  )
}

export const defineMarks = (used: ReadonlySet<string>) =>
  TEAMS.map(
    (color, i) =>
      (used.has(`crown${i}`) ? `<g id="crown${i}">${crown(color)}</g>` : '') +
      (used.has(`flag${i}`) ? `<g id="flag${i}">${pennant(color)}</g>` : ''),
  ).join('')

// The same marks for the agent's card, with words for who cannot see them.
export function crest({ leads, isIn }: Kin, lang: Lang = 'en') {
  const say = WORDS[lang]
  const both = leads !== undefined && isIn !== undefined
  const width = both ? 21 : 12
  const words = [leads === undefined ? '' : say.leads(say.teams[leads]!), isIn === undefined ? '' : say.isIn(say.teams[isIn]!)]

  return {
    width: width * 2,
    height: 26,
    alt: words.filter(Boolean).join(', '),
    source:
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width * 2}" height="26" viewBox="0 0 ${width} 13" shape-rendering="crispEdges">` +
      (leads === undefined ? '' : `<g transform="translate(1.5 5)">${crown(TEAMS[leads]!)}</g>`) +
      (isIn === undefined ? '' : `<g transform="translate(${both ? 13 : 2} 2)">${pennant(TEAMS[isIn]!)}</g>`) +
      '</svg>',
  }
}
