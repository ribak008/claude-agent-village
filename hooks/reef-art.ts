import { canvas } from './canvas'
import { range } from './pixels'

// The scenery of the "reef" theme, from the sunny surface to the vents at the
// bottom. The places are where the neon city has its own.

export const WIDTH = 240
export const CUT = 168
export const BOTTOM = 408

const INK = '#0a1a30'
const WATER = ['#3cc3cf', '#29aac4', '#1d92b8', '#1679a6', '#126391', '#0e4e7b', '#0b3c66', '#082c52', '#061f3f', '#04142b']
const DEPTHS = [14, 40, 76, 118, 160, 204, 248, 292, 334, 372]

// From the lit edge of a ledge down to its rock.
type Tone = readonly [edge: string, sand: string, shade: string, rock: string, crack: string]
const SUNNY: Tone = ['#ffe9b0', '#efcf8a', '#cda768', '#5d7fa3', '#48678c']
const DIM: Tone = ['#d7cfa4', '#b6ad88', '#8f8c78', '#3d5f88', '#2f4c73']

export function paintReef(): [string, string] {
  const { at, set, box, disc, polygon, line, roll, paths } = canvas(WIDTH, BOTTOM, 11)

  // --- Things that grow or lie about ---

  const weed = (x: number, y: number, h: number, light: string, dark: string) => {
    for (const i of range(0, h, 1)) {
      const sway = Math.round(Math.sin(i / 4 + x) * 2)
      box(x + sway, y - i, 2, 1, i % 5 < 2 ? dark : light)
      if (i % 6 === 2) box(x + sway + 2, y - i, 2, 1, light)
      if (i % 6 === 5) box(x + sway - 2, y - i, 2, 1, light)
    }
  }
  const fan = (x: number, y: number, size: number, light: string, dark: string) => {
    for (const degrees of range(-60, 61, 20)) {
      const angle = (degrees * Math.PI) / 180
      line(x, y, x + Math.sin(angle) * size, y - Math.cos(angle) * size, Math.abs(degrees) % 40 ? dark : light, 2)
    }
    box(x - 1, y - 3, 4, 4, dark)
  }
  const tubes = (x: number, y: number, light: string, dark: string, heights: readonly number[]) =>
    heights.forEach((h, i) => {
      box(x + i * 5, y - h, 4, h, light)
      box(x + i * 5 + 3, y - h, 1, h, dark)
      box(x + i * 5 + 1, y - h, 2, 1, dark)
    })
  const brain = (x: number, y: number, r: number, light: string, dark: string) => {
    disc(x, y, r, r * 0.8, light, y)
    for (const i of range(2 - r, r - 1, 3)) box(x + i, y - Math.round(r * 0.45) + (i & 1), 2, 1, dark)
  }
  const starfish = (x: number, y: number, color: string) => {
    box(x - 3, y, 7, 1, color)
    box(x, y - 2, 1, 3, color)
    box(x - 2, y + 1, 2, 2, color)
    box(x + 1, y + 1, 2, 2, color)
  }
  // A shelf of rock from one wall, thicker by the wall, with sand on top.
  const ledge = (from: number, to: number, y: number, [edge, sand, shade, rock, crack]: Tone, drop: number) => {
    for (const x of range(from, to, 1)) {
      const depth = (from === 0 ? to - x : x - from) / (to - from)
      const bottom = y + Math.max(5, Math.round(drop * Math.min(1, depth * 1.5 + 0.12) + Math.sin(x / 5) * 2))
      const top = y + Math.round(Math.sin(x / 9) * 0.8)
      for (const j of range(top, bottom, 1)) {
        const isCrack = (j + Math.floor(x / 7) * 3) % 11 < 2
        set(x, j, j === top ? edge : j < top + 5 ? sand : j < top + 7 ? shade : isCrack ? crack : rock)
      }
    }
    for (const j of range(y + 1, y + 6, 1))
      for (const x of range(from, to, 1))
        if (at(x, j) === sand && roll() < 0.05) box(x, j, 2, 1, (px, py) => (at(px, py) === sand ? shade : undefined))
  }

  // --- Water, sky and the far reef ---

  for (const y of range(0, BOTTOM, 1))
    for (const x of range(0, WIDTH, 1)) {
      const depth = DEPTHS.findLastIndex((edge, i) => y >= edge + Math.sin(x / 17 + i * 2) * 3 + Math.sin(x / 7 + i) * 1.2)
      set(x, y, y < 14 ? '#c9f0f2' : WATER[Math.max(depth, 0)]!)
    }
  for (const [x, y, rx, ry] of [[30, 6, 11, 3], [40, 8, 9, 2], [214, 5, 10, 2]] as const) disc(x, y, rx, ry, '#ffffff')
  box(68, 2, 8, 8, '#ffe27a')
  box(70, 1, 4, 10, '#ffe27a')
  for (const x of range(0, WIDTH, 1)) {
    const y = 13 + Math.round(Math.sin(x / 6))
    set(x, y, '#ffffff')
    set(x, y + 1, '#9fe8e6')
    for (const j of range(y + 2, 16, 1)) set(x, j, WATER[0]!)
  }
  polygon([[150, 8], [196, 8], [190, 18], [157, 18]], (_, y) => (y > 15 ? '#7a2f2a' : y < 10 ? '#f7efe0' : '#d9483b'))
  box(168, 1, 14, 7, '#f7efe0')
  box(171, 3, 3, 3, '#2a6f97')
  box(176, 3, 3, 3, '#2a6f97')
  for (const [y, color, humps] of [
    [124, '#1a88ae', [[104, 26, 42], [140, 30, 34], [120, 18, 54]]],
    [210, '#115c88', [[116, 30, 34], [140, 26, 46]]],
    [330, '#0a3159', [[110, 24, 60], [134, 22, 44], [120, 30, 30]]],
  ] as const)
    for (const [x, rx, ry] of humps) disc(x, y, rx, ry, color, y)
  weed(103, 124, 34, '#1fa08f', '#178576')
  weed(134, 124, 26, '#1fa08f', '#178576')
  weed(106, 210, 30, '#136a78', '#0f5566')
  weed(137, 330, 40, '#136a78', '#0f5566')
  weed(103, 330, 34, '#136a78', '#0f5566')

  // --- Shipwreck: a galleon with a library in its hold ---

  ledge(0, 104, 113, SUNNY, 46)
  line(57, 78, 64, 34, '#5a3524', 3)
  line(48, 48, 76, 52, '#5a3524', 2)
  polygon([[50, 50], [75, 53], [73, 72], [66, 68], [62, 75], [56, 69], [49, 72]], (x, y) => ((x + y) % 9 === 0 ? '#cfc3a0' : '#efe6c9'))
  polygon([[65, 34], [78, 37], [66, 42]], '#d9483b')
  polygon([[6, 72], [36, 75], [92, 82], [101, 70], [97, 100], [88, 114], [20, 114], [10, 100]], (x, y) => {
    const plank = (y + Math.round(x / 14)) % 6

    return plank === 0 ? '#5a3524' : plank === 1 ? '#a8683f' : '#8b5232'
  })
  polygon([[5, 56], [37, 60], [37, 77], [6, 74]], (_, y) => (y % 5 === 0 ? '#6b3f28' : '#9c5f3a'))
  line(4, 55, 38, 59, '#c98a55', 2)
  line(6, 73, 96, 82, '#c98a55', 2)
  line(92, 82, 102, 69, '#c98a55', 2)
  for (const x of [10, 19, 28]) {
    box(x, 63, 6, 7, INK)
    box(x + 1, 64, 4, 5, '#ffd86b')
  }
  disc(56, 98, 25, 13, '#3b2118')
  disc(56, 98, 23, 11, '#1d1220')
  const books = ['#ff6b6b', '#ffd86b', '#5ad1b3', '#6fb7ff', '#f4a3d8', '#f7efe0']
  for (const [y, from, to] of [[96, 38, 75], [106, 42, 71]] as const) {
    for (let x = from; x < to; ) {
      const w = 2 + Math.floor(roll() * 2)
      const h = 5 + Math.floor(roll() * 3)
      box(x, y - h, w, h, books[Math.floor(roll() * books.length)]!)
      x += w + (roll() < 0.2 ? 2 : 0)
    }
    box(from - 1, y, to - from + 2, 2, '#a8683f')
  }
  fan(93, 114, 11, '#ff7fa8', '#e2557f')
  tubes(1, 114, '#ffa24d', '#dd7a2c', [7, 12, 9])
  brain(82, 114, 6, '#c77dff', '#9d55d6')
  starfish(24, 117, '#ff6b57')

  // --- Shipyard: a submarine half built, hung from the boat ---

  ledge(136, 240, 113, SUNNY, 46)
  line(186, 18, 186, 58, '#3a4a5c')
  box(180, 57, 13, 3, '#8d99a8')
  box(183, 60, 7, 5, '#5c6a7a')
  for (const x of [158, 176, 196, 212]) {
    box(x, 100, 3, 14, '#7a4a2c')
    box(x - 2, 102, 7, 2, '#a8683f')
  }
  disc(187, 88, 34, 14, '#b97a12')
  disc(187, 87, 34, 13, '#ffcf3a')
  disc(187, 83, 31, 8, '#ffe27a')
  disc(187, 86, 33, 9, '#ffcf3a')
  box(178, 66, 18, 12, '#ffcf3a')
  box(178, 66, 18, 2, '#ffe27a')
  box(193, 66, 3, 12, '#e0a120')
  box(182, 69, 4, 4, '#2a6f97')
  box(188, 69, 4, 4, '#2a6f97')
  box(172, 58, 2, 17, '#8d99a8')
  box(168, 57, 6, 3, '#5c6a7a')
  for (const x of [166, 181, 196]) {
    disc(x, 88, 5, 5, '#c98412')
    disc(x, 88, 3, 3, '#1d6f9c')
    box(x - 2, 86, 2, 2, '#bff0ff')
  }
  polygon([[206, 79], [219, 82], [219, 94], [206, 98]], '#22405e')
  for (const x of [208, 212, 216]) box(x, 81, 1, 15, '#8d99a8')
  box(206, 88, 13, 1, '#8d99a8')
  box(221, 85, 5, 5, '#8d99a8')
  box(226, 79, 2, 17, '#d9483b')
  box(150, 84, 4, 8, '#ffe9a0')
  box(141, 103, 14, 2, '#a8683f')
  box(142, 105, 2, 9, '#7a4a2c')
  box(152, 105, 2, 9, '#7a4a2c')
  box(143, 99, 4, 4, '#d9483b')
  box(149, 100, 5, 2, '#8d99a8')
  fan(233, 114, 10, '#ff9d5c', '#e0723a')
  tubes(222, 114, '#e06bd0', '#b447a6', [5, 9, 6])
  starfish(204, 117, '#ffd23f')

  // --- Plaza: a coral table in the middle of the current ---

  polygon([[98, 155], [142, 155], [131, 172], [126, 190], [116, 190], [109, 172]], (x, y) => ((y + x) % 9 < 2 ? '#2f5a86' : '#3d6d99'))
  disc(120, 153, 37, 5, '#cda768')
  disc(120, 152, 37, 4, '#efcf8a')
  disc(120, 151, 34, 3, '#ffe9b0')
  fan(89, 151, 9, '#ff7fa8', '#e2557f')
  brain(150, 152, 6, '#5ad1b3', '#38a58a')
  starfish(108, 153, '#ff6b57')
  tubes(140, 151, '#ffd23f', '#dba520', [4, 6])

  // --- Jelly Lounge: those who wait float in bubbles ---

  const jelly = (x: number, y: number, r: number, light: string, dark: string, shine: string) => {
    disc(x, y, r, r * 0.85, light, y + 1)
    disc(x - r * 0.35, y - r * 0.4, r * 0.3, r * 0.22, shine)
    for (const i of range(-r, r, 3)) box(x + i, y + 1, 2, 2, dark)
    for (const i of range(2 - r, r - 1, 4))
      for (const j of range(0, r * 1.7, 1)) set(x + i + Math.round(Math.sin(j / 2.5 + i) * 1.4), y + 3 + j, j % 4 < 3 ? light : dark)
  }
  jelly(12, 203, 10, '#c98bff', '#9a5ce0', '#ecd4ff')
  jelly(94, 199, 9, '#ff9ccf', '#e066a8', '#ffe0f0')
  ledge(0, 104, 230, DIM, 11)
  for (const x of [30, 52, 74]) {
    disc(x, 231, 9, 4, '#e8a7c8')
    disc(x, 229, 9, 3, '#ffd9ea')
    for (const i of range(-6, 8, 4)) box(x + i, 231, 1, 3, '#c77da3')
  }

  // --- Pearl Grotto: lights, and a clam with its pearl ---

  polygon(
    [[136, 196], [150, 184], [172, 176], [204, 175], [228, 183], [240, 190], [240, 306], [134, 306], [138, 260], [132, 230]],
    (x, y) => ((y * 2 + x) % 23 < 4 ? '#24466f' : (x * 2 + y) % 31 < 4 ? '#416a96' : '#325680'),
  )
  disc(188, 252, 43, 50, '#132a4a')
  disc(188, 256, 40, 48, '#1b2f5c')
  disc(188, 268, 33, 36, '#2a3a70')
  for (const i of range(0, 13, 1)) {
    const x = 152 + i * 6
    const y = 214 + Math.round(Math.sin((i / 12) * Math.PI) * 9)
    set(x, y - 1, '#8a6b45')
    set(x + 3, y, '#8a6b45')
    box(x, y, 3, 3, ['#ffd86b', '#ff8fb1', '#7ff0dc'][i % 3]!)
  }
  disc(188, 270, 22, 7, '#a25c9a')
  disc(188, 268, 22, 6, '#e79bd0')
  for (const i of range(-18, 20, 5)) line(188 + i * 0.6, 274, 188 + i, 267, '#c275b0')
  disc(188, 252, 24, 12, '#c275b0', 258)
  disc(188, 253, 21, 10, '#ffd0ea', 259)
  for (const i of range(-16, 18, 6)) line(188 + i * 0.4, 259, 188 + i, 247, '#eba6d2')
  disc(188, 261, 7, 7, '#cfd9ff')
  disc(187, 260, 6, 6, '#ffffff')
  ledge(136, 240, 303, DIM, 34)
  tubes(143, 304, '#5ad1b3', '#38a58a', [8, 14, 10])
  fan(228, 304, 12, '#c98bff', '#9a5ce0')
  for (const [x, color] of [[166, '#ffd86b'], [212, '#ff8fb1']] as const) {
    box(x, 295, 2, 9, '#e9e2c8')
    disc(x, 293, 4, 3, color, 294)
  }

  // --- Treasure Dig: a chest among old columns ---

  polygon([[0, 252], [20, 246], [60, 248], [90, 256], [102, 280], [104, 318], [0, 318]], (x, y) => ((y * 2 + x) % 19 < 3 ? '#143660' : '#0f2c52'))
  for (const [x, h] of [[70, 50], [86, 34]] as const) {
    box(x, 316 - h, 9, h, '#8fa3bd')
    for (const i of [1, 4, 7]) box(x + i, 316 - h, 1, h, '#6c82a0')
    box(x - 2, 312 - h, 13, 4, '#b5c6da')
    box(x - 2, 312, 13, 3, '#b5c6da')
  }
  disc(28, 316, 27, 11, '#b6ad88', 317)
  disc(26, 315, 22, 8, '#d7cfa4', 317)
  box(12, 293, 28, 13, '#6b3f28')
  box(12, 293, 28, 2, '#ffd23f')
  box(12, 299, 28, 1, '#4a2a1b')
  for (const x of [12, 24, 38]) box(x, 293, 2, 13, '#d99a1e')
  polygon([[10, 292], [14, 279], [40, 277], [42, 290]], '#8b5232')
  line(14, 279, 40, 277, '#ffd23f', 2)
  for (const _ of range(0, 22, 1)) disc(16 + roll() * 21, 290 - roll() * 5, 1.5, 1, roll() < 0.5 ? '#ffd23f' : '#ffe98a')
  box(20, 284, 3, 3, '#ff5d73')
  box(31, 285, 3, 3, '#5ad1ff')
  for (const _ of range(0, 9, 1)) box(42 + roll() * 16, 312 + roll() * 4, 3, 1, '#ffd23f')
  ledge(0, 104, 317, DIM, 26)

  // --- Vents: chimneys and lava on the dark floor ---

  for (const x of range(0, WIDTH, 1)) {
    const top = 392 + Math.round(Math.sin(x / 8) * 1.2)
    for (const y of range(top, BOTTOM, 1))
      set(x, y, y === top ? '#5a6488' : y < top + 4 ? '#3a4468' : (x * 3 + y * 5) % 37 < 5 ? '#1f2848' : '#2a3356')
  }
  for (const [x, h, w] of [[20, 42, 13], [43, 30, 10], [62, 17, 7], [222, 44, 13], [199, 28, 10], [179, 16, 7]] as const) {
    const top = 394 - h
    polygon([[x - w, 394], [x - w * 0.45, top], [x + w * 0.45, top], [x + w, 394]], (px, py) =>
      (py * 2 + px) % 13 < 3 ? '#2b3050' : px > x + 1 ? '#363c60' : '#4b5279',
    )
    box(x - Math.round(w * 0.45), top, Math.round(w * 0.9), 2, '#ffb347')
    box(x - Math.round(w * 0.3), top + 2, Math.round(w * 0.6), 2, '#ff6a3d')
    line(x, top + 6, x - 2, 388, '#ff6a3d')
  }
  for (const [x0, y0, x1, y1] of [[8, 402, 30, 405], [74, 399, 98, 402], [98, 402, 110, 399], [140, 401, 166, 398], [190, 403, 214, 400]] as const) {
    line(x0, y0, x1, y1, '#c43d2a', 2)
    line(x0, y0, x1, y1, '#ffb347')
  }
  for (const x of [80, 84, 88, 154, 158, 162]) {
    const h = 7 + (x % 5)
    box(x, 393 - h, 2, h, '#e9e2d8')
    box(x - 1, 390 - h, 4, 3, '#ff4f5e')
  }

  return [paths(0, CUT), paths(CUT, BOTTOM)]
}
