import type { AgentRow, Zone } from '../types'
import { rowsOf, seats, type Point } from './draw'
import { zoneOf } from './places'

// Walking from place to place. The map may be drawn again at any moment, which
// restarts its animations, so a walk is never "started": from the trail an
// agent leaves (where it went, and when) any drawing works out how far along
// it is, and animates only what is left.

export const WALK_MS = 1800
const TRAIL_KEPT = 12

// The row, with a new stop on its trail if it now belongs somewhere else. A
// trail whose last walk is over is forgotten: only turns made on the way count.
export function follow(old: AgentRow | undefined, row: AgentRow, now: number): AgentRow {
  if (!old || zoneOf(old) === zoneOf(row)) return row
  const last = old.trail?.stops.at(-1)
  const isOnTheWay = last !== undefined && now - last.at < WALK_MS
  const trail = isOnTheWay ? old.trail! : { from: zoneOf(old), stops: [] }
  const all = [...trail.stops, { zone: zoneOf(row), at: now }]
  const stops = all.slice(-TRAIL_KEPT)

  return { ...row, trail: { from: all[all.length - stops.length - 1]?.zone ?? trail.from, stops } }
}

// A theme's streets: one trunk road running north to south, and for each place
// the height of the lane that joins it to the trunk.
export type Streets = {
  trunk: number
  spots: Record<Zone, Point>
  lanes: Record<Zone, number>
}

// From a point in the arm of one place (or on the trunk) to the end point in
// another, along the lanes.
function route({ trunk, lanes }: Streets, start: Point, arm: Zone, to: Zone, end: Point): Point[] {
  const [x, y] = start
  const lane = lanes[to]
  const enter: Point[] = [[end[0], lane], end]
  if (x !== trunk && arm === to) return y === lane ? [start, ...enter] : [start, end]
  const leave: Point[] = x === trunk ? [] : [[x, lanes[arm]], [trunk, lanes[arm]]]

  return [start, ...leave, [trunk, lane], ...enter]
}

const span = (a: Point, b: Point) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1])
const length = (path: readonly Point[]) => path.slice(1).reduce((sum, point, i) => sum + span(path[i]!, point), 0)

// What is left of a path after a share of it is walked.
function rest(path: readonly Point[], share: number): Point[] {
  let left = length(path) * share
  for (let i = 1; i < path.length; i++) {
    const [a, b] = [path[i - 1]!, path[i]!]
    const step = span(a, b)
    if (left < step) {
      const part = left / step

      return [[a[0] + (b[0] - a[0]) * part, a[1] + (b[1] - a[1]) * part], ...path.slice(i)]
    }
    left -= step
  }

  return path.slice(-1)
}

export type Walk = { path: Point[]; keyTimes: number[]; seconds: number }

// The walk an agent has left at `now`, if it is on one. `start` and `end` are
// its seats in the first and the last place.
export function walkOf(row: AgentRow, now: number, streets: Streets, start: Point, end: Point): Walk | undefined {
  const { trail } = row
  const last = trail?.stops.at(-1)
  if (!trail || !last || now < last.at || now - last.at >= WALK_MS) return undefined

  let arm = trail.from
  let point = start
  let path: Point[] = []
  trail.stops.forEach(({ zone, at }, i) => {
    path = route(streets, point, arm, zone, zone === last.zone && at === last.at ? end : streets.spots[zone])
    const until = trail.stops[i + 1]?.at ?? now
    const left = rest(path, Math.min((until - at) / WALK_MS, 1))
    // Once the trunk is behind, it is in the arm of where it was going.
    if (!left.some(([x]) => x === streets.trunk)) arm = zone
    point = left[0]!
    path = left
  })
  const whole = length(path)
  if (!whole) return undefined

  let walked = 0
  const keyTimes = path.map((one, i) => (i ? (walked += span(path[i - 1]!, one)) / whole : 0))

  return { path, keyTimes, seconds: (WALK_MS - (now - last.at)) / 1000 }
}

// Everyone who is walking at `now`, seat to seat.
export function walks(rows: readonly AgentRow[], now: number, streets: Streets) {
  const seatIn = (row: AgentRow, zone: Zone, here: readonly AgentRow[]) => {
    const { front, back } = rowsOf(here)

    return seats(front, back, streets.spots[zone]).get(row) ?? streets.spots[zone]
  }

  return new Map(
    rows.flatMap(row => {
      if (!row.trail) return []
      const { from } = row.trail
      const zone = zoneOf(row)
      // Its old seat: the one it would have had it stayed.
      const start = seatIn(row, from, rows.filter(one => one === row || zoneOf(one) === from))
      const end = seatIn(row, zone, rows.filter(one => zoneOf(one) === zone))
      const walk = walkOf(row, now, streets, start, end)

      return walk ? [[row, walk] as const] : []
    }),
  )
}

export function isCrossing({ path }: Walk, top: number, bottom: number) {
  const ys = path.map(([, y]) => y)

  return Math.max(...ys) >= top && Math.min(...ys) < bottom
}

const round = (value: number) => Math.round(value * 10) / 10

// Opens a group that walks the way left and stays at its end. What is drawn in
// it stands at (`x`, `y`) when the group is not moved.
export function walkway({ path, keyTimes, seconds }: Walk, x: number, y: number) {
  const at = path.map(point => `${round(point[0] - x)} ${round(point[1] - y)}`)

  return (
    `<g transform="translate(${at[0]})"><animateTransform attributeName="transform" type="translate" values="${at.join(';')}" ` +
    `keyTimes="${keyTimes.map(time => +time.toFixed(4)).join(';')}" dur="${seconds}s" fill="freeze"/>`
  )
}
