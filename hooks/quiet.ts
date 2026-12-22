import type { AgentRow, Calls } from '../types'
import { moodOf } from './places'

// Noticing an agent that has done nothing for a while. It is told as quiet,
// not as stuck: it may well be thinking.

export const QUIET_MS = 180_000

// A tool call began (1) or ended (-1). Only agents still listed are kept.
export const count = (calls: Calls, id: string, step: 1 | -1, now: number, listed: ReadonlySet<string>): Calls => ({
  ...Object.fromEntries(Object.entries(calls).filter(([one]) => listed.has(one))),
  [id]: { open: Math.max((calls[id]?.open ?? 0) + step, 0), at: now },
})

// The rows, with `quietSince` on those that have gone quiet and off the rest.
// An agent is not quiet while a tool of its runs, however long, nor while one
// it sent is still at work.
export function listen(rows: readonly AgentRow[], calls: Calls, now: number): AgentRow[] {
  const isLive = (row: AgentRow) => ['running', 'waiting'].includes(moodOf(row.status))
  const awaited = new Set(rows.filter(isLive).map(row => row.parentId))

  return rows.map(row => {
    const { quietSince, ...rest } = row
    const { open = 0, at = 0 } = calls[row.id] ?? {}
    const since = Math.max(at, row.startedAt ?? now, row.wokenAt ?? 0)
    const isQuiet = moodOf(row.status) === 'running' && !open && !awaited.has(row.id) && now - since >= QUIET_MS
    if (isQuiet) return quietSince === since ? row : { ...rest, quietSince: since }

    return quietSince === undefined ? row : rest
  })
}

// A tag with a question mark for the side of a quiet agent, 7 by 9.
export const QUIET_TAG =
  '<g id="quiet"><path fill="#2a1420" d="M0 0h7v9h-7z"/><path fill="#fbbf24" d="M1 1h5v7h-5z"/>' +
  '<path fill="#2a1420" d="M2 2h3v2h-1v1h-1v-2h-1zM3 6h1v1h-1z"/></g>'

export const quietTag = (x: number, y: number) =>
  `<use href="#quiet" x="${x}" y="${y}"><animate attributeName="opacity" values="1;.45;1" dur="1.6s" repeatCount="indefinite"/></use>`
