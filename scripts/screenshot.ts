// Renders each theme's map with sample subagents in every place and state, and
// saves the README's screenshots: docs/images/village.png, neon.png and
// reef.png.
//
// Run with bun from the repo root: bun scripts/screenshot.ts
// It needs Playwright with Chromium (preinstalled in Claude Code cloud
// sessions; elsewhere: npm i -g playwright && npx playwright install chromium).

import { mkdirSync } from 'fs'
import { join } from 'path'
import { chromium } from 'playwright'

import { city } from '../hooks/city'
import { reef } from '../hooks/reef'
import { village } from '../hooks/village'
import type { AgentRow } from '../types'

const OUT = join(import.meta.dir, '../docs/images')
const WIDTH = 640

let n = 0
const agent = (type: string, description: string, status: string, lastTool?: string): AgentRow => ({
  id: `a${++n}`,
  type,
  description,
  status,
  lastTool,
  toolCount: 3 + n,
})

const rows: AgentRow[] = [
  agent('Explore', 'Map the auth flow', 'running', 'Read'),
  agent('general-purpose', 'Read the API docs', 'running', 'WebFetch'),
  agent('Explore', 'Find usages of login()', 'running', 'Grep'),
  agent('Explore', 'Search for TODOs', 'running', 'Glob'),
  agent('general-purpose', 'Refactor the session store', 'running', 'Edit'),
  agent('general-purpose', 'Write unit tests', 'running', 'Write'),
  agent('general-purpose', 'Run the test suite', 'running', 'Bash'),
  agent('general-purpose', 'Follow the checklist', 'running', 'Skill'),
  agent('Plan', 'Await review', 'waiting', 'Read'),
  agent('Explore', 'Check the changelog', 'completed', 'Read'),
  agent('general-purpose', 'Fix the flaky test', 'failed', 'Bash'),
  agent('Explore', 'List the endpoints', 'completed', 'Grep'),
]

// Two families: the one on the session store sent three, the test runner one.
for (const [child, parent] of [[3, 5], [6, 5], [2, 5], [10, 7]] as const) rows[child - 1]!.parentId = `a${parent}`

mkdirSync(OUT, { recursive: true })
const browser = await chromium.launch()
for (const [name, draw, ground] of [['village', village, '#adbc3a'], ['neon', city, '#0e0a20'], ['reef', reef, '#0a3c66']] as const) {
  const page = await browser.newPage({ viewport: { width: WIDTH, height: 900 }, deviceScaleFactor: 2 })
  await page.setContent(`<!doctype html><html><body style="margin:0;background:${ground}">
<div style="display:flex;flex-direction:column;width:${WIDTH}px">${draw(rows).join('')}</div></body></html>`)
  // Let the short loops (smoke, sparks, pages) get into view.
  await page.waitForTimeout(1200)
  const path = join(OUT, `${name}.png`)
  await page.locator('div').first().screenshot({ path })
  console.log(`wrote ${path}`)
}
await browser.close()
