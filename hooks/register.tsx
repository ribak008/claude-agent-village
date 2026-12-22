import { atom, read, update } from 'claude-code'
import type { AgentInfo, EngineInterface, Register } from 'claude-code'

import type { AgentRow, Lang, Theme } from '../types'
import { city, portrait } from './city'
import { MOODS, NEWS_MS, THEMES, formatDuration, isTheme, moodOf, zoneOf, type Mood } from './places'
import { crest, families } from './family'
import { count, listen } from './quiet'
import { diver, reef } from './reef'
import { record, report } from './stats'
import { village } from './village'
import { follow } from './walk'
import { WORDS, isLang } from './words'

const PANE = 'agent-monitor'
const agents = atom({ plugin: 'agent-monitor', key: 'agents' } as const, [], {
  shape: 'agents-4',
})
// Open tool calls, to tell when an agent goes quiet. Kept out of the rows, and
// never read while drawing: the end of a call is no reason to draw again.
const calls = atom({ plugin: 'agent-monitor', key: 'calls' } as const, {})
// The agents that ended, for the sum of the session: the list forgets them.
const past = atom({ plugin: 'agent-monitor', key: 'past' } as const, {})
// Ids taken away with "Clear camp". The engine keeps listing an agent after it
// ends, so without this the next refresh would bring it back.
const cleared = atom({ plugin: 'agent-monitor', key: 'cleared' } as const, [])
const CLEARED_KEPT = 200
// How each theme draws its map, and the agent of a card if it does.
const MAPS: Record<Theme, typeof village> = { village, neon: city, reef }
const FACES: Partial<Record<Theme, typeof portrait>> = { neon: portrait, reef: diver }

// The look of the pane, and its language below. The atom redraws it; the store
// keeps the choice for the next sessions.
const theme = atom({ plugin: 'agent-monitor', key: 'theme' } as const, 'village')

const isOver = (status: string) => ['completed', 'failed', 'killed'].includes(status)

// Merges the engine's roster into what was seen, so an agent the roster drops
// stays on the pane, marked as completed. `now` stamps when an agent is first
// seen and when it is first seen over; it is passed in to keep this pure.
// Agents in `gone` were cleared from the camp: they stay out.
function merge(seen: readonly AgentRow[], roster: readonly AgentInfo[], now: number, gone: ReadonlySet<string>) {
  const before = new Map(seen.map(row => [row.id, row]))
  const listed = new Set(roster.map(one => one.id))
  const next = new Map(
    seen.filter(row => !gone.has(row.id)).map(row => [
      row.id,
      !isOver(row.status) && !listed.has(row.id) ? { ...row, status: 'completed' } : row,
    ]),
  )

  for (const { id, type, description, status, parentId } of roster) {
    if (gone.has(id)) continue
    const old = next.get(id)
    // Put back to work after it ended: its time starts over, and it can end,
    // and be news, again.
    const isBack = old !== undefined && isOver(old.status) && !isOver(status)
    const times = isBack ? { startedAt: now, endedAt: undefined } : {}
    const woken = old && moodOf(old.status) !== 'running' && moodOf(status) === 'running' ? { wokenAt: now } : {}
    next.set(id, { toolCount: 0, startedAt: now, ...old, ...times, ...woken, id, type, description, status, parentId })
  }

  return [...next.values()]
    .map(row => (isOver(row.status) && row.endedAt === undefined ? { ...row, endedAt: now } : row))
    .map(row => follow(before.get(row.id), row, now))
    .slice(-50)
}

// Writes down whoever ended among these rows.
async function remember($: EngineInterface, rows: readonly AgentRow[]) {
  const known = await read($, past)
  if (record(known, rows) !== known) await update($, past, all => record(all, rows))
}

async function refresh($: EngineInterface) {
  const roster = await $.agent.list()
  const now = await $.clock.now()
  const seen = await read($, agents)
  const gone = new Set(await read($, cleared))
  const heard = await read($, calls)
  const look = (rows: readonly AgentRow[]) => listen(merge(rows, roster, now, gone), heard, now)
  // Skips the write, and its redraw, when nothing changed. The merge runs
  // again inside the updater so a concurrent count is not overwritten.
  if (JSON.stringify(look(seen)) !== JSON.stringify(seen)) {
    let ended: AgentRow[] = []
    let latest: readonly AgentRow[] = []
    await update($, agents, rows => {
      const next = look(rows)
      ended = endings(rows, next)
      latest = next

      return next
    })
    await remember($, latest)
    const spoken = await read($, lang)
    for (const row of ended) $.ui.toast(farewell(row, spoken))
  }
}

// Takes the finished and failed agents off the list and the map, and
// remembers their ids so a refresh does not bring them back.
async function clearCamp($: EngineInterface) {
  const rows = await read($, agents)
  await remember($, rows)
  const over = rows.filter(row => isOver(row.status)).map(row => row.id)
  await update($, cleared, ids => [...ids, ...over.filter(id => !ids.includes(id))].slice(-CLEARED_KEPT))
  const gone = new Set(over)
  await update($, agents, rows => rows.filter(row => !gone.has(row.id)))
}

// The agents a merge saw finish or fail: live before, over after. One that is
// first seen already over, or that was over before a reload, is not news.
function endings(before: readonly AgentRow[], after: readonly AgentRow[]) {
  const wasLive = new Set(before.filter(row => !isOver(row.status)).map(row => row.id))

  return after.filter(row => wasLive.has(row.id) && isOver(row.status))
}

function farewell(row: AgentRow, spoken: Lang) {
  const mood = moodOf(row.status)
  const time = row.startedAt === undefined ? undefined : formatDuration((row.endedAt ?? row.startedAt) - row.startedAt)

  return `${MOODS[mood].mark} ${WORDS[spoken].ended(row.type, row.description, mood === 'failed', time)}`
}

const TICK_MS = 2000

// Refreshes, then redraws while any agent is live so its time moves on, and
// until a last ending is no longer news so the party is taken down. After
// that there is nothing to move, and the map keeps its animations.
async function tick($: EngineInterface) {
  await refresh($)
  const now = await $.clock.now()
  const isMoving = (row: AgentRow) =>
    !isOver(row.status) || (row.endedAt !== undefined && now - row.endedAt < NEWS_MS + 2 * TICK_MS)
  if ((await read($, agents)).some(isMoving)) $.ui.invalidate('ui.render')
}

const lang = atom({ plugin: 'agent-monitor', key: 'lang' } as const, 'en')

// The version that was loaded, for the foot of the pane; blank if it cannot be
// told. Read once at the start: after an update the folder may hold a newer
// one than what is running.
const version = atom({ plugin: 'agent-monitor', key: 'version' } as const, '')

async function ownVersion($: EngineInterface) {
  try {
    const manifest = JSON.parse(await $.fs.read(`${$.plugin.root}/.claude-plugin/plugin.json`))

    return typeof manifest.version === 'string' ? manifest.version : ''
  } catch {
    return ''
  }
}

// Answers `/agents-monitor theme [name]` and `/agents-monitor lang [name]`.
async function choose($: EngineInterface, option: 'theme' | 'lang', name: string) {
  const all = Object.keys(option === 'theme' ? THEMES : WORDS).join(', ')
  const say = async () => WORDS[await read($, lang)].options[option]
  if (!name) return (await say()).now(await (option === 'theme' ? read($, theme) : read($, lang)), all)
  if (option === 'theme' && isTheme(name)) await update($, theme, () => name)
  else if (option === 'lang' && isLang(name)) await update($, lang, () => name)
  else return (await say()).none(name, all)
  await $.store.set(option, name)

  return (await say()).set(name)
}

const RANK: Record<Mood, number> = { running: 0, waiting: 1, failed: 2, done: 3 }

// Busy agents first, newest first within each state. The stored order stays
// as it is: the map picks each worker's look from it.
const ordered = (rows: readonly AgentRow[]) =>
  rows
    .map((row, i) => ({ row, i }))
    .sort((a, b) => RANK[moodOf(a.row.status)] - RANK[moodOf(b.row.status)] || b.i - a.i)
    .map(({ row }) => row)

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const own = await ownVersion($)
    await update($, version, () => own)
    const saved = await $.store.get('theme')
    if (isTheme(saved)) await update($, theme, (): Theme => saved)
    const spoken = await $.store.get('lang')
    if (isLang(spoken)) await update($, lang, (): Lang => spoken)
    const { about, title } = WORDS[await read($, lang)]
    await $.command.register({
      name: 'agents-monitor',
      description: about,
      argumentHint: `theme ${Object.keys(THEMES).join('|')} · lang ${Object.keys(WORDS).join('|')} · stats`,
    })
    void $.ui.open({ id: PANE, title })
    // Catches status changes no event reports, such as a killed agent.
    $.clock.every(TICK_MS, () => void tick($))

    return next(e)
  })

  on('command.run', { command: 'agents-monitor' }, async ($, e) => {
    const [word, name = ''] = e.args.trim().toLowerCase().split(/\s+/)
    if (word === 'stats') {
      await refresh($)
      const now = await $.clock.now()

      return { text: report(await read($, past), await read($, agents), now, await read($, lang)) }
    }
    const answer = word === 'theme' || word === 'lang' ? await choose($, word, name) : undefined
    const { opened, title } = WORDS[await read($, lang)]
    await refresh($)
    await $.ui.open({ id: PANE, title })

    return { text: answer ?? opened }
  })

  on('agent.spawn', async ($, e, next) => {
    const spawned = await next(e)
    await refresh($)

    return spawned
  })

  on('tool.call', async ($, e, next) => {
    const { agentId, tool } = e
    if (agentId !== undefined) {
      // Only an agent started before the mod loaded has no row yet.
      const rows = await read($, agents)
      if (!rows.some(row => row.id === agentId)) await refresh($)
      const now = await $.clock.now()
      await update($, agents, rows =>
        rows.map(row =>
          row.id === agentId
            ? follow(row, { ...row, toolCount: row.toolCount + 1, lastTool: tool, quietSince: undefined }, now)
            : row,
        ),
      )
      const log = async (step: 1 | -1) => {
        const listed = new Set((await read($, agents)).map(row => row.id))
        const at = await $.clock.now()
        await update($, calls, all => count(all, agentId, step, at, listed))
      }
      await log(1)
      try {
        return await next(e)
      } finally {
        await log(-1)
      }
    }

    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    const result = await next(e)
    if (e.agentId !== undefined) await refresh($)

    return result
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text, Button, Progress } = $.ui.resolve(e)
    const rows = await read($, agents)
    const now = await $.clock.now()
    const look = await read($, theme)
    const own = await read($, version)
    const { tall, places } = THEMES[look]
    const spoken = await read($, lang)
    const say = WORDS[spoken]
    // The terminal has no Svg element; it keeps the list alone.
    let map = null
    // What stands for an agent on the map, for its card to show too.
    let face = (_: AgentRow): ReturnType<typeof Box> | null => null
    if (e.surface !== 'terminal') {
      const { Svg } = $.ui.resolve(e)
      // Without an explicit size the frame stays small. A column is about
      // 8 CSS pixels; the theme says how tall each half is for its width.
      const width = Math.min(640, Math.max(320, e.props.bodyColumns * 8))
      map = (
        <Box flexDirection="column">
          {MAPS[look](rows, now, spoken).map((source, i) => (
            <Svg
              source={source}
              width={width}
              height={Math.round(width * tall[i]!)}
              alt={say.map(look, i === 0 ? 'north' : 'south', rows.length)}
              isInteractive
            />
          ))}
        </Box>
      )
      const kin = families(rows)
      const mark = (row: AgentRow) => {
        const one = kin.get(row)

        return one ? <Svg {...crest(one, spoken)} /> : null
      }
      face = mark
      const pet = FACES[look]
      if (pet) {
        face = row => (
          <Box flexDirection="row" alignItems="center" flexShrink={0}>
            <Svg source={pet(row, rows.indexOf(row))} width={42} height={39} alt={say.pet(say.moods[moodOf(row.status)])} />
            {mark(row)}
          </Box>
        )
      }
    }

    const tally = (mood: Mood) => rows.filter(row => moodOf(row.status) === mood).length
    const finished = tally('done') + tally('failed')
    const isTerminal = e.surface === 'terminal'

    return (
      <Box flexDirection="column" gap={1}>
        {rows.length > 0 && (
          <Box flexDirection="column" gap={1}>
            <Box flexDirection="row" gap={2} flexWrap="wrap">
              {(['running', 'waiting', 'done', 'failed'] as const)
                .filter(mood => tally(mood) > 0)
                .map(mood => (
                  <Text key={`tally-${mood}`} color={MOODS[mood].ink}>
                    {MOODS[mood].mark} {tally(mood)} {say.moods[mood]}
                  </Text>
                ))}
            </Box>
            <Progress
              label={say.progress}
              value={finished}
              max={rows.length}
              valueText={say.finishedOf(finished, rows.length)}
            />
            {finished > 0 && (
              <Box flexDirection="row">
                <Button key="clear-camp" onPress={() => clearCamp($)}>
                  {say.clear[look]}
                </Button>
              </Box>
            )}
          </Box>
        )}
        {map}
        {rows.length === 0 && (
          <Box flexDirection="column">
            <Text dimColor>{say.none}</Text>
            <Text dimColor>{say.calm[look]}</Text>
          </Box>
        )}
        {ordered(rows).map(row => {
          const mood = moodOf(row.status)
          const place = { ...places[zoneOf(row)], ...say.places[look][zoneOf(row)] }
          const isDone = mood === 'done' || mood === 'failed'
          const ink = row.quietSince === undefined ? MOODS[mood].ink : 'warning'
          const doing =
            row.quietSince !== undefined
              ? say.quiet(formatDuration(now - row.quietSince))
              : mood === 'running'
                ? place.doing
                : say.moods[mood]
          const time =
            row.startedAt === undefined ? '' : `${formatDuration((row.endedAt ?? now) - row.startedAt)} · `

          return (
            <Box
              key={`card-${row.id}`}
              flexDirection="row"
              justifyContent="space-between"
              alignItems="center"
              gap={1}
              marginLeft={row.parentId ? 2 : 0}
              {...(isTerminal ? {} : { borderStyle: 'round', borderColor: ink, paddingX: 1 })}
            >
              {face(row)}
              <Box flexDirection="column" flexShrink={1} flexGrow={1}>
                <Text bold={mood === 'running'} dimColor={isDone}>
                  {row.parentId ? '└ ' : ''}
                  <Text color={ink}>{row.quietSince === undefined ? MOODS[mood].mark : '?'}</Text> {row.type} · {row.description}
                </Text>
                <Text dimColor>
                  {place.icon} {place.name} · {doing} ·{' '}
                  {time}
                  {say.calls(row.toolCount)}
                  {row.lastTool ? ` · ${say.last(row.lastTool)}` : ''}
                </Text>
              </Box>
              <Button key={`view-${row.id}`} onPress={() => $.ui.view({ agentId: row.id })}>
                {say.view}
              </Button>
            </Box>
          )
        })}
        {own && (
          <Box flexDirection="row" justifyContent="flex-end">
            <Text dimColor>
              v{own}
            </Text>
          </Box>
        )}
      </Box>
    )
  })
}
