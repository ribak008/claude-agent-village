import type { AgentRow } from '../types'

export type Zone = 'library' | 'workshop' | 'mine' | 'campfire' | 'pond' | 'square'

// What each place of the village means. The map and the list read the same
// table, so a place has one name, one icon and one color everywhere.
export const PLACES: Record<Zone, { name: string; icon: string; doing: string; color: string }> = {
  library: { name: 'Library', icon: '📚', doing: 'reading', color: '#c0392b' },
  workshop: { name: 'Workshop', icon: '🔨', doing: 'building', color: '#2e7d5b' },
  mine: { name: 'Mine', icon: '⛏', doing: 'searching', color: '#8a5a2b' },
  square: { name: 'Crossroads', icon: '🧭', doing: 'working', color: '#6b5bd2' },
  pond: { name: 'River', icon: '💤', doing: 'waiting', color: '#2b8fbd' },
  campfire: { name: 'Camp', icon: '🔥', doing: 'resting', color: '#e07b24' },
}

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

export type Mood = 'running' | 'waiting' | 'done' | 'failed'

export function moodOf(status: string): Mood {
  if (status === 'completed') return 'done'
  if (status === 'failed' || status === 'killed') return 'failed'
  if (status === 'waiting' || status === 'idle' || status === 'pending') return 'waiting'

  return 'running'
}

// `ink` is a theme key for the pane, `hex` the same idea drawn on the map.
export const MOODS: Record<Mood, { label: string; mark: string; ink: string; hex: string }> = {
  running: { label: 'working', mark: '●', ink: 'claude', hex: '#4ade80' },
  waiting: { label: 'waiting', mark: '◐', ink: 'warning', hex: '#fbbf24' },
  done: { label: 'done', mark: '✓', ink: 'success', hex: '#9ca3af' },
  failed: { label: 'failed', mark: '✕', ink: 'error', hex: '#ef4444' },
}

export function zoneOf({ status, lastTool }: AgentRow): Zone {
  const mood = moodOf(status)
  if (mood === 'done' || mood === 'failed') return 'campfire'
  if (mood === 'waiting') return 'pond'

  return TOOL_ZONES[lastTool ?? ''] ?? 'square'
}

// How long an agent has run: `45s`, `2m 14s`, `1h 3m`.
export function formatDuration(ms: number): string {
  const seconds = Math.max(0, Math.floor(ms / 1000))
  if (seconds < 60) return `${seconds}s`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ${seconds % 60}s`

  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`
}
