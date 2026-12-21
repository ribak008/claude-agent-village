// Renders the village with sample subagents in every place and state, and
// saves a screenshot for the README at docs/images/village.png.
//
// Run with bun from the repo root: bun scripts/screenshot.ts
// It needs Playwright with Chromium (preinstalled in Claude Code cloud
// sessions; elsewhere: npm i -g playwright && npx playwright install chromium).

import { mkdirSync } from 'fs'
import { join } from 'path'
import { chromium } from 'playwright'

import { village } from '../hooks/village'
import type { AgentRow } from '../types'

const OUT = join(import.meta.dir, '../docs/images/village.png')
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
  agent('Plan', 'Await review', 'waiting', 'Read'),
  agent('Explore', 'Check the changelog', 'completed', 'Read'),
  agent('general-purpose', 'Fix the flaky test', 'failed', 'Bash'),
  agent('Explore', 'List the endpoints', 'completed', 'Grep'),
]

const [north, south] = village(rows)
const html = `<!doctype html><html><body style="margin:0;background:#adbc3a">
<div style="display:flex;flex-direction:column;width:${WIDTH}px">
${north}
${south}
</div></body></html>`

mkdirSync(join(OUT, '..'), { recursive: true })
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: WIDTH, height: 900 }, deviceScaleFactor: 2 })
await page.setContent(html)
// Let the short loops (smoke, sparks, pages) get into view.
await page.waitForTimeout(1200)
await page.locator('div').first().screenshot({ path: OUT })
await browser.close()
console.log(`wrote ${OUT}`)
