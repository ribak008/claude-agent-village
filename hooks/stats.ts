import type { AgentRow, Lang, Past } from '../types'
import { MOODS, formatDuration, moodOf, type Mood } from './places'
import { WORDS } from './words'

// What the session's agents did. The list forgets: it holds the last fifty and
// is cleared by hand. So each agent that ends is written down here as well.

const PAST_KEPT = 1000

const isOver = (row: AgentRow) => ['done', 'failed'].includes(moodOf(row.status))
const span = (row: AgentRow, now: number) => Math.max((row.endedAt ?? now) - (row.startedAt ?? row.endedAt ?? now), 0)

// Writes down the rows that have ended. One that ended, went back to work and
// ended again keeps the time of all its runs. The same object comes back when
// there is nothing new.
export function record(past: Past, rows: readonly AgentRow[]): Past {
  const news = rows.filter(row => isOver(row) && row.endedAt !== undefined && past[row.id]?.endedAt !== row.endedAt)
  if (!news.length) return past
  const all = Object.entries({ ...past, ...Object.fromEntries(news.map(row => [row.id, sum(past, row, 0)])) })

  return Object.fromEntries(all.slice(-PAST_KEPT))
}

function sum(past: Past, row: AgentRow, now: number) {
  const { type, description, status, toolCount, endedAt } = row
  const known = past[row.id]
  // Already written down as it is.
  if (known && isOver(row) && known.endedAt === endedAt) return known

  return { type, description, status, calls: toolCount, ms: (known?.ms ?? 0) + span(row, now), endedAt }
}

// The answer to `/agents-monitor stats`.
export function report(past: Past, rows: readonly AgentRow[], now: number, lang: Lang): string {
  const { moods, stats } = WORDS[lang]
  const all = Object.values({ ...past, ...Object.fromEntries(rows.map(row => [row.id, sum(past, row, now)])) })
  if (!all.length) return stats.none

  const count = (mood: Mood) => all.filter(one => moodOf(one.status) === mood).length
  const states = (['running', 'waiting', 'done', 'failed'] as const)
    .filter(mood => count(mood))
    .map(mood => `${MOODS[mood].mark} ${count(mood)} ${moods[mood]}`)
  // One first seen already over has no time to tell.
  const timed = all.filter(one => one.ms > 0)
  const total = timed.reduce((ms, one) => ms + one.ms, 0)
  const calls = all.reduce((sum, one) => sum + one.calls, 0)
  const top = (key: 'calls' | 'ms') => all.reduce((best, one) => (one[key] > best[key] ? one : best))
  const name = ({ type, description }: (typeof all)[number]) => `${type} · ${description}`
  const [busiest, longest] = [top('calls'), top('ms')]

  return [
    [stats.agents(all.length), ...states].join(' · '),
    ...(total ? [stats.time(formatDuration(total), formatDuration(total / timed.length))] : []),
    stats.calls(calls),
    // With one agent there is no one to compare it with.
    ...(all.length > 1 && busiest.calls ? [stats.busiest(name(busiest), busiest.calls)] : []),
    ...(all.length > 1 && longest.ms ? [stats.longest(name(longest), formatDuration(longest.ms))] : []),
  ].join('\n')
}
