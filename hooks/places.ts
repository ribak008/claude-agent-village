import type { AgentRow, Theme, Zone } from '../types'

export type { Zone }

type Places = Record<Zone, { icon: string; color: string }>

// What each place means, in each theme. The map and the list read the same
// table, so a place has one icon and one color everywhere. Its name is in `words.ts`.
const VILLAGE: Places = {
  library: { icon: '📚', color: '#c0392b' },
  workshop: { icon: '🔨', color: '#2e7d5b' },
  mine: { icon: '⛏', color: '#8a5a2b' },
  square: { icon: '🧭', color: '#6b5bd2' },
  pond: { icon: '💤', color: '#2b8fbd' },
  forge: { icon: '⚒️', color: '#b5452c' },
  campfire: { icon: '🔥', color: '#e07b24' },
}

const NEON: Places = {
  library: { icon: '💾', color: '#22e6ff' },
  workshop: { icon: '🦾', color: '#ff3ec8' },
  mine: { icon: '📡', color: '#4dfca0' },
  square: { icon: '🚦', color: '#b9a4ff' },
  pond: { icon: '💤', color: '#6cc0ff' },
  forge: { icon: '⚙️', color: '#ffd84d' },
  campfire: { icon: '🔋', color: '#ff8a3d' },
}

const REEF: Places = {
  library: { icon: '📖', color: '#ffe27a' },
  workshop: { icon: '🛠', color: '#ffcf3a' },
  mine: { icon: '🗝', color: '#ffd86b' },
  square: { icon: '🪸', color: '#ffb1cb' },
  pond: { icon: '🫧', color: '#e2c2ff' },
  forge: { icon: '🌋', color: '#ff9d5c' },
  campfire: { icon: '🐚', color: '#ffd0ea' },
}

// `tall` is the height of each half of the map, north and south, for a width of 1.
export const THEMES: Record<Theme, { tall: readonly [number, number]; places: Places }> = {
  village: { tall: [0.7, 0.7], places: VILLAGE },
  neon: { tall: [0.7, 1], places: NEON },
  reef: { tall: [0.7, 1], places: REEF },
}

export const isTheme = (value: unknown): value is Theme =>
  typeof value === 'string' && Object.keys(THEMES).includes(value)

const TOOL_ZONES: Record<string, Zone> = {
  Read: 'library',
  WebFetch: 'library',
  WebSearch: 'library',
  Edit: 'workshop',
  Write: 'workshop',
  NotebookEdit: 'workshop',
  Grep: 'mine',
  Glob: 'mine',
  Bash: 'forge',
}

export type Mood = 'running' | 'waiting' | 'done' | 'failed'

export function moodOf(status: string): Mood {
  if (status === 'completed') return 'done'
  if (status === 'failed' || status === 'killed') return 'failed'
  if (status === 'waiting' || status === 'idle' || status === 'pending') return 'waiting'

  return 'running'
}

// `ink` is a theme key for the pane, `hex` the same idea drawn on the map.
export const MOODS: Record<Mood, { mark: string; ink: string; hex: string }> = {
  running: { mark: '●', ink: 'claude', hex: '#4ade80' },
  waiting: { mark: '◐', ink: 'warning', hex: '#fbbf24' },
  done: { mark: '✓', ink: 'success', hex: '#9ca3af' },
  failed: { mark: '✕', ink: 'error', hex: '#ef4444' },
}

export function zoneOf({ status, lastTool }: AgentRow): Zone {
  const mood = moodOf(status)
  if (mood === 'done' || mood === 'failed') return 'campfire'
  if (mood === 'waiting') return 'pond'

  return TOOL_ZONES[lastTool ?? ''] ?? 'square'
}

// How long the camp celebrates, or fumes over, an agent that just ended.
export const NEWS_MS = 8000

// Whether an agent ended moments ago. The map asks this instead of being told
// of the moment itself, since it is drawn again at any time. An agent first
// seen already over has both stamps equal: it is history, not news. One put
// back to work keeps its old stamp, so its state counts too.
export const isNews = ({ status, startedAt, endedAt }: AgentRow, now: number) =>
  ['done', 'failed'].includes(moodOf(status)) &&
  startedAt !== undefined && endedAt !== undefined && endedAt > startedAt && now >= endedAt && now - endedAt < NEWS_MS

// How long an agent has run: `45s`, `2m 14s`, `1h 3m`.
export function formatDuration(ms: number): string {
  const seconds = Math.max(0, Math.floor(ms / 1000))
  if (seconds < 60) return `${seconds}s`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ${seconds % 60}s`

  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`
}
