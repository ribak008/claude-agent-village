// Draws the plugin's icon, a house half in the village and half in the neon
// city, and saves it at .claude-plugin/icon.png.
//
// Run with bun from the repo root: bun scripts/icon.ts

import { writeFileSync } from 'fs'
import { join } from 'path'
import { crc32, deflateSync } from 'zlib'

const OUT = join(import.meta.dir, '../.claude-plugin/icon.png')
const GRID = 32
const SCALE = 32
const MIDDLE = GRID / 2

const pixels: string[][] = Array.from({ length: GRID }, () => Array<string>(GRID).fill('#000000'))

// Every block has a day color and a night one; the middle line parts them.
function block(x: number, y: number, w: number, h: number, day: string, night = day) {
  for (let py = Math.max(y, 0); py < Math.min(y + h, GRID); py++)
    for (let px = Math.max(x, 0); px < Math.min(x + w, GRID); px++) pixels[py]![px] = px < MIDDLE ? day : night
}

const INK = '#2a1420'
const CYAN = '#22e6ff'
const PINK = '#ff3ec8'

block(0, 0, GRID, GRID, '#8fd8f2', '#170b33')
// Sun and cloud; stars and a far tower.
block(2, 3, 4, 4, '#ffd84d')
block(1, 11, 4, 2, '#ffffff')
block(2, 10, 2, 1, '#ffffff')
for (const [x, y] of [[21, 2], [29, 4], [25, 6]] as const) block(x, y, 1, 1, '#ffffff')
block(28, 13, 4, 14, '#000000', '#2d1657')
for (const [x, y] of [[29, 15], [31, 17], [29, 19]] as const) block(x, y, 1, 1, PINK)
// Ground.
block(0, 26, GRID, 6, '#8bbf3a', '#241a4d')
block(0, 26, GRID, 1, '#a9d957', PINK)
for (const [x, y] of [[2, 28], [6, 30], [10, 29]] as const) block(x, y, 2, 1, '#6fa02c')
for (const x of [19, 24, 29]) block(x, 29, 3, 1, '#ffd84d')
// Chimney and antenna.
block(8, 5, 3, 6, INK)
block(9, 6, 1, 5, '#b98b5e')
block(23, 4, 1, 7, CYAN)
block(22, 3, 3, 1, PINK)
// Roof, two pixels wider on each side at every step.
for (let step = 0; step < 12; step++) {
  const half = step + 2
  block(MIDDLE - half, 4 + step, half * 2, 1, INK, CYAN)
  block(MIDDLE - half + 1, 4 + step, half * 2 - 2, 1, step % 3 === 2 ? '#b52f2f' : '#e2503f', step % 3 === 2 ? '#5b2a9c' : '#3a1c73')
}
block(MIDDLE - 14, 15, 28, 1, INK, CYAN)
// Walls, windows, door.
block(5, 16, 22, 10, INK, CYAN)
block(6, 16, 20, 10, '#f2d9a6', '#120a2b')
block(7, 18, 5, 5, INK, PINK)
block(8, 19, 3, 3, '#7fc8e8')
block(20, 18, 5, 5, INK, PINK)
block(21, 19, 3, 3, '#000000', '#ffb3ec')
block(13, 18, 6, 8, INK, CYAN)
block(14, 19, 4, 7, '#9a5a2c', '#0f6f86')
block(17, 22, 1, 1, '#ffd84d')

function chunk(type: string, data: Uint8Array) {
  const body = Buffer.concat([Buffer.from(type), data])
  const size = Buffer.alloc(4)
  const sum = Buffer.alloc(4)
  size.writeUInt32BE(data.length)
  sum.writeUInt32BE(crc32(body))

  return Buffer.concat([size, body, sum])
}

const side = GRID * SCALE
const header = Buffer.alloc(13)
header.writeUInt32BE(side, 0)
header.writeUInt32BE(side, 4)
// Eight bits a channel, RGB.
header.set([8, 2, 0, 0, 0], 8)
const lines = pixels.flatMap(row => {
  const line = Buffer.from(`00${row.map(color => color.slice(1).repeat(SCALE)).join('')}`, 'hex')

  return Array<Buffer>(SCALE).fill(line)
})
writeFileSync(
  OUT,
  Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(Buffer.concat(lines), { level: 9 })),
    chunk('IEND', new Uint8Array()),
  ]),
)
console.log(`wrote ${OUT}`)
