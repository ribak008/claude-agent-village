// Pixel-level tools for the map art in hooks/assets.ts.
//
// NORTH and SOUTH are a background rect plus one stroked <path> per color,
// each a list of 1px-high runs (`M`/`m` move, `h` paints). `decode` turns a
// half into a 320×224 grid of colors (null where the grass background shows)
// and `encode` writes it back in the same form: an untouched map comes back
// byte for byte (`bun scripts/map.ts check`).
//
// Edit the map by writing a small script that loads, changes and saves:
//
//   import { load, save, templates, mend, stamp } from './map'
//   const { north, south } = load()
//   const t = templates(north, south)
//   mend(south, [north, south], t.heart, 207, 226)   // take a flower away
//   stamp(south, t.heart, 180, 268)                  // and put it elsewhere
//   save(north, south)
//
// Always start from the map as it is in git: a script run twice edits its
// own output.
//
// Run with bun from the repo root: bun scripts/map.ts <command>
//   check                 round-trip both halves and report their sizes
//   render <dir> [grid]   write north.svg and south.svg at 4×, with a 16px grid
//   free <dir>            mark the plain-grass 16×16 spots away from the places
//   flowers               list every flower on the map, by kind

import { readFileSync, writeFileSync } from 'fs'
import { join } from 'path'

const ASSETS = join(import.meta.dir, '../hooks/assets.ts')
export const BG = '#adbc3a'
export const OUTLINE = '#141b1b'
const TUFT = '#a8a129'
const W = 320
const H = 224

export type Grid = { top: number; px: (string | null)[][] }
/** Pixels relative to a corner: [dx, dy, color]. */
export type Sprite = [number, number, string][]

// --- reading and writing -------------------------------------------------

export function decode(svg: string, top: number): Grid {
  const px = Array.from({ length: H }, () => Array<string | null>(W).fill(null))
  for (const path of svg.matchAll(/<path stroke="([^"]+)" d="([^"]+)"/g)) {
    const color = path[1]!
    let x = 0
    let y = 0
    for (const [, op, a, b] of path[2]!.matchAll(/([Mmh])(-?[\d.]+)(?:\s(-?[\d.]+))?/g)) {
      if (op === 'M') [x, y] = [+a!, +b!]
      else if (op === 'm') [x, y] = [x + +a!, y + +b!]
      else for (let i = 0; i < +a!; i++, x++) px[Math.floor(y) - top]![x] = color
    }
  }
  return { top, px }
}

export function encode(g: Grid): string {
  const paths = new Map<string, string>()
  const pen = new Map<string, [number, number]>()
  for (let r = 0; r < H; r++)
    for (let x = 0; x < W; ) {
      const c = g.px[r]![x]
      if (!c) { x++; continue }
      let n = 1
      while (g.px[r]![x + n] === c) n++
      const y = r + g.top + 0.5
      const p = pen.get(c)
      paths.set(c, `${paths.get(c) ?? ''}${p ? `m${x - p[0]} ${y - p[1]}` : `M${x} ${y}`}h${n}`)
      pen.set(c, [x + n, y])
      x += n
    }
  return `<rect y="${g.top}" width="${W}" height="${H}" fill="${BG}"/>` +
    [...paths].map(([c, d]) => `<path stroke="${c}" d="${d}"/>`).join('')
}

const line = (name: string) => new RegExp(`^export const ${name} = (".*")$`, 'm')

export function load(file = ASSETS) {
  const text = readFileSync(file, 'utf8')
  const half = (name: string) => JSON.parse(text.match(line(name))![1]!) as string
  return { north: decode(half('NORTH'), 0), south: decode(half('SOUTH'), H) }
}

export function save(north: Grid, south: Grid, file = ASSETS) {
  let text = readFileSync(file, 'utf8')
  for (const [name, g] of [['NORTH', north], ['SOUTH', south]] as const)
    text = text.replace(line(name), () => `export const ${name} = ${JSON.stringify(encode(g))}`)
  writeFileSync(file, text)
}

// --- looking and painting ------------------------------------------------

/** The color at map coordinates; undefined off this half. */
export const at = (g: Grid, x: number, y: number) =>
  x < 0 || x >= W || y < g.top || y >= g.top + H ? undefined : g.px[y - g.top]![x]

export function set(g: Grid, x: number, y: number, color: string | null) {
  if (at(g, x, y) !== undefined) g.px[y - g.top]![x] = color
}

/** Copy a box from one place to another, e.g. a clean fence post (16px period). */
export function copy(g: Grid, from: [number, number], to: [number, number], w: number, h: number, src = g) {
  const box = Array.from({ length: h }, (_, dy) => Array.from({ length: w }, (_, dx) => at(src, from[0] + dx, from[1] + dy)))
  box.forEach((row, dy) => row.forEach((c, dx) => c !== undefined && set(g, to[0] + dx, to[1] + dy, c)))
}

export function cut(g: Grid, x0: number, y0: number, x1: number, y1: number): Sprite {
  const out: Sprite = []
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const c = at(g, x, y)
    if (c) out.push([x - x0, y - y0, c])
  }
  return out
}

/** Paint a sprite, or erase it back to grass. */
export function stamp(g: Grid, s: Sprite, x: number, y: number, erase = false) {
  for (const [dx, dy, c] of s) set(g, x + dx, y + dy, erase ? null : c)
}

/** Where a sprite appears: corners where at least `share` of its pixels match. */
export function find(g: Grid, s: Sprite, share = 1) {
  const hits: [number, number][] = []
  for (let y = g.top - 16; y < g.top + H; y++) for (let x = -16; x < W; x++) {
    let ok = 0
    for (const [dx, dy, c] of s) if (at(g, x + dx, y + dy) === c) ok++
    if (ok >= s.length * share) hits.push([x, y])
  }
  return hits
}

/** The pixels every copy agrees on: a clean sprite from copies on different ground. */
export function common(copies: [Grid, number, number][], w = 18, h = 18): Sprite {
  const out: Sprite = []
  for (let dy = -2; dy < h; dy++) for (let dx = -2; dx < w; dx++) {
    const cs = copies.map(([g, x, y]) => at(g, x + dx, y + dy))
    if (cs[0] && cs.every(c => c === cs[0])) out.push([dx, dy, cs[0]])
  }
  return out
}

/** True when a sprite at x, y would land only on grass. */
export const fits = (g: Grid, s: Sprite, x: number, y: number) =>
  s.every(([dx, dy]) => { const c = at(g, x + dx, y + dy); return c === null || c === TUFT })

/**
 * Take a sprite drawn over something away and fill the hole from the place on
 * the map (either half) whose surroundings match best: another copy of the
 * fence, roof or stall underneath. Over a tree or bush, plain erasing is
 * enough, since their tops are the grass color. `avoid` lists corners of other
 * sprites being removed, so the fill is not taken from under one of them.
 * Check the result by eye: a weak score means no good copy exists, and the
 * spot needs a hand fix.
 */
export function mend(g: Grid, sources: Grid[], s: Sprite, x: number, y: number, avoid: [number, number, number][] = [], margin = 6) {
  const holes = new Set(s.map(([dx, dy]) => `${x + dx},${y + dy}`))
  const xs = s.map(p => x + p[0])
  const ys = s.map(p => y + p[1])
  const around: [number, number, string | null][] = []
  for (let yy = Math.min(...ys) - margin; yy <= Math.max(...ys) + margin; yy++)
    for (let xx = Math.min(...xs) - margin; xx <= Math.max(...xs) + margin; xx++) {
      const c = at(g, xx, yy)
      if (c !== undefined && !holes.has(`${xx},${yy}`)) around.push([xx, yy, c])
    }
  let best = { score: -1, src: sources[0]!, dx: 0, dy: 0 }
  for (const src of sources) for (let sy = src.top; sy < src.top + H; sy++) for (let sx = 0; sx < W; sx++) {
    const dx = sx - x
    const dy = sy - y
    if (src.top === g.top && Math.abs(dx) < 8 && Math.abs(dy) < 8) continue
    if (avoid.some(([ax, ay, top]) => top === src.top && Math.abs(ax - sx) < 17 && Math.abs(ay - sy) < 17)) continue
    if (s.some(([px, py]) => at(src, x + px + dx, y + py + dy) === undefined)) continue
    let score = 0
    for (const [cx, cy, c] of around) if (at(src, cx + dx, cy + dy) === c) score += c === null ? 0.25 : 1
    if (score > best.score) best = { score, src, dx, dy }
  }
  const fill = s.map(([px, py]) => at(best.src, x + px + best.dx, y + py + best.dy)!)
  s.forEach(([px, py], i) => set(g, x + px, y + py, fill[i]!))
  const solid = around.filter(([, , c]) => c !== null).length
  return { score: `${best.score}/${solid}`, from: [x + best.dx, y + best.dy, best.src.top] }
}

// --- flowers ---------------------------------------------------------------

// One clean copy of each flower, on plain grass; the rest are found from it.
const SEEDS = {
  sunflower: ['south', 64, 224, 78, 237],
  heart: ['south', 271, 298, 284, 311],
  daisy: ['north', 118, 42, 135, 55],
  orange: ['north', 6, 82, 22, 98],
} as const

export function flowers(north: Grid, south: Grid) {
  const halves = { north, south }
  return Object.fromEntries(Object.entries(SEEDS).map(([kind, [half, x0, y0, x1, y1]]) => {
    const seed = cut(halves[half], x0, y0, x1, y1)
    const copies = [north, south].flatMap(g => find(g, seed, 0.97).map(([x, y]) => [g, x, y] as [Grid, number, number]))
    return [kind, copies]
  })) as Record<keyof typeof SEEDS, [Grid, number, number][]>
}

/** A clean sprite of each flower, for stamp, fits and mend. */
export function templates(north: Grid, south: Grid) {
  const all = flowers(north, south)
  return Object.fromEntries(Object.entries(all).map(([kind, copies]) => [kind, common(copies)])) as Record<keyof typeof SEEDS, Sprite>
}

// --- looking at it -------------------------------------------------------

// Where villagers stand (SPOTS in hooks/village.ts), with room for their
// bubbles above and their label below. Keep decorations out of these.
const PLACES = [[56, 96], [248, 96], [152, 118], [112, 182], [72, 308], [222, 280]] as const
export const crowded = (x: number, y: number) =>
  PLACES.some(([px, py]) => x + 16 > px - 30 && x < px + 46 && y + 16 > py - 24 && y < py + 32)

export function svg(g: Grid, extra = '', scale = 4) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W * scale}" height="${H * scale}" viewBox="0 ${g.top} ${W} ${H}" shape-rendering="crispEdges">${encode(g)}${extra}</svg>`
}

function grid(top: number) {
  let out = ''
  for (let x = 0; x <= W; x += 16)
    out += `<line x1="${x}" y1="${top}" x2="${x}" y2="${top + H}" stroke="#f0f" stroke-width=".2"/><text x="${x + 1}" y="${top + 5}" font-size="4" fill="#f0f">${x}</text>`
  for (let y = top; y <= top + H; y += 16)
    out += `<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="#f0f" stroke-width=".2"/><text x="1" y="${y - 1}" font-size="4" fill="#f0f">${y}</text>`
  return out
}

if (import.meta.main) {
  const [command, dir, option] = process.argv.slice(2)
  const { north, south } = load()
  const both = [['north', north], ['south', south]] as const

  if (command === 'check') {
    const text = readFileSync(ASSETS, 'utf8')
    for (const [name, g] of both) {
      const original = JSON.parse(text.match(line(name.toUpperCase()))![1]!) as string
      const same = encode(g) === original
      console.log(`${name}: ${original.length} bytes, round trip ${same ? 'exact' : 'DIFFERS'}`)
      if (!same) process.exitCode = 1
    }
  } else if (command === 'render' && dir) {
    for (const [name, g] of both) writeFileSync(join(dir, `${name}.svg`), svg(g, option === 'grid' ? grid(g.top) : ''))
    console.log(`wrote ${dir}/north.svg and ${dir}/south.svg`)
  } else if (command === 'free' && dir) {
    for (const [name, g] of both) {
      let marks = ''
      for (let y = g.top; y <= g.top + H - 16; y += 4) for (let x = 0; x <= W - 16; x += 4) {
        const box: Sprite = []
        for (let dy = -1; dy < 17; dy++) for (let dx = -1; dx < 17; dx++) box.push([dx, dy, ''])
        if (!crowded(x, y) && fits(g, box, x, y)) marks += `<rect x="${x + 6}" y="${y + 6}" width="4" height="4" fill="#00f" opacity=".6"/>`
      }
      writeFileSync(join(dir, `${name}-free.svg`), svg(g, marks + grid(g.top)))
    }
    console.log(`wrote ${dir}/north-free.svg and ${dir}/south-free.svg (a blue dot marks the middle of a free 16×16 spot)`)
  } else if (command === 'flowers') {
    for (const [kind, copies] of Object.entries(flowers(north, south)))
      console.log(`${kind}: ${copies.map(([g, x, y]) => `${g.top ? 'south' : 'north'} ${x},${y}`).join(' · ')}`)
  } else {
    console.log('usage: bun scripts/map.ts check | render <dir> [grid] | free <dir> | flowers')
    process.exitCode = 2
  }
}
