// Films each theme's map while sample subagents go about their work, and saves
// the README's animations: docs/images/village.gif, neon.gif and reef.gif.
//
// Run with bun from the repo root: bun scripts/film.ts
// It needs ffmpeg, and Playwright with Chromium (see scripts/screenshot.ts).
//
// The map is drawn again at every event and every two seconds, as the pane
// does, and each frame is taken at an exact time: a run always films the same.

import { mkdtempSync, rmSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import { chromium, type Browser } from 'playwright'

import { city } from '../hooks/city'
import { reef } from '../hooks/reef'
import { village } from '../hooks/village'
import { follow } from '../hooks/walk'
import type { AgentRow } from '../types'

const OUT = join(import.meta.dir, '../docs/images')
// A GIF counts in hundredths of a second: 8 of them a frame.
const FRAME_MS = 80
const LENGTH_MS = 16_800
const REDRAW_MS = 2000
// The clock of the story; any time but zero does.
const EPOCH = 1_000_000

type Event = readonly [at: number, id: string, change: Partial<AgentRow>]

const STORY: readonly Event[] = [
  [0, 'a1', { type: 'general-purpose', description: 'Refactor the store', lastTool: 'Read' }],
  [800, 'a2', { type: 'Explore', description: 'Find usages', parentId: 'a1' }],
  [1300, 'a2', { lastTool: 'Grep' }],
  [1700, 'a3', { type: 'general-purpose', description: 'Write unit tests', parentId: 'a1' }],
  [2300, 'a3', { lastTool: 'Write' }],
  [3000, 'a1', { lastTool: 'Edit' }],
  [3700, 'a4', { type: 'Explore', description: 'Read the API docs' }],
  [4300, 'a4', { lastTool: 'WebFetch' }],
  [5200, 'a3', { lastTool: 'Bash' }],
  [6000, 'a2', { lastTool: 'Read' }],
  [7000, 'a1', { status: 'waiting' }],
  [8200, 'a2', { status: 'completed' }],
  [9300, 'a3', { status: 'failed' }],
  [10_200, 'a1', { status: 'running', lastTool: 'Bash' }],
  [11_000, 'a4', { lastTool: 'Edit' }],
  [13_000, 'a1', { status: 'completed' }],
  [13_400, 'a4', { status: 'completed' }],
]

const apply = (rows: readonly AgentRow[], [at, id, change]: Event): AgentRow[] => {
  const now = EPOCH + at
  if (!rows.some(row => row.id === id))
    return [...rows, { id, type: '', description: '', status: 'running', toolCount: 1, startedAt: now - 1, ...change }]
  const isOver = change.status === 'completed' || change.status === 'failed'

  return rows.map(row =>
    row.id === id ? follow(row, { ...row, ...change, ...(isOver ? { endedAt: now } : {}) }, now) : row,
  )
}

// The map as it is drawn at each redraw, by time.
function drawings(draw: typeof village) {
  const times = new Set(STORY.map(([at]) => at))
  for (let at = 0; at < LENGTH_MS; at += REDRAW_MS) times.add(at)

  return [...times]
    .sort((a, b) => a - b)
    .map(at => ({
      at,
      svg: draw(STORY.filter(([when]) => when <= at).reduce(apply, [] as AgentRow[]), EPOCH + at).join(''),
    }))
}

// `width` is a whole number of times the map's own, so the pixels stay even.
async function film(browser: Browser, name: string, draw: typeof village, width: number, height: number) {
  const dir = mkdtempSync(join(tmpdir(), `film-${name}-`))
  const page = await browser.newPage({ viewport: { width, height } })
  await page.setContent(`<style>body{margin:0}svg{display:block;width:${width}px;height:auto}</style><main></main>`)
  const all = drawings(draw)
  let shown: (typeof all)[number] | undefined
  for (let i = 0; i * FRAME_MS < LENGTH_MS; i++) {
    const now = i * FRAME_MS
    const current = all.findLast(({ at }) => at <= now)!
    if (current !== shown)
      await page.evaluate(svg => void (document.querySelector('main')!.innerHTML = svg), current.svg)
    shown = current
    await page.evaluate(
      seconds =>
        document.querySelectorAll('svg').forEach(svg => {
          svg.pauseAnimations()
          svg.setCurrentTime(seconds)
        }),
      (now - current.at) / 1000,
    )
    await page.screenshot({ path: join(dir, `${`${i}`.padStart(4, '0')}.png`) })
  }
  await page.close()

  const path = join(OUT, `${name}.gif`)
  const made = Bun.spawnSync([
    'ffmpeg',
    '-v',
    'error',
    '-y',
    '-framerate',
    `${1000 / FRAME_MS}`,
    '-i',
    join(dir, '%04d.png'),
    '-vf',
    'split[a][b];[a]palettegen=max_colors=160[p];[b][p]paletteuse=dither=none:diff_mode=rectangle',
    '-loop',
    '0',
    path,
  ])
  rmSync(dir, { recursive: true })
  if (!made.success) throw new Error(`ffmpeg failed: ${made.stderr}`)
  console.log(`wrote ${path}, ${(Bun.file(path).size / 1e6).toFixed(1)} MB`)
}

const browser = await chromium.launch()
// Only the themes named after the script's name, or all of them.
const asked = process.argv.slice(2)
const films = [
  ['village', village, 640, 896],
  ['neon', city, 480, 816],
  ['reef', reef, 480, 816],
] as const
await Promise.all(
  films
    .filter(([name]) => !asked.length || asked.includes(name))
    .map(([name, draw, width, height]) => film(browser, name, draw, width, height)),
)
await browser.close()
