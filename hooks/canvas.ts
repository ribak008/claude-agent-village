import { dice, range } from './pixels'

// A grid of pixels to paint on, for art with round and slanted shapes, and a
// compact way to turn it into paths.

type Paint = string | ((x: number, y: number) => string | undefined)
type Dot = readonly [x: number, y: number]

export function canvas(width: number, height: number, seed: number) {
  const rows = range(0, height, 1).map(() => Array<string>(width).fill('#000'))
  const roll = dice(seed)
  const at = (x: number, y: number) => rows[y]?.[x]

  const set = (x: number, y: number, paint: Paint) => {
    const [px, py] = [Math.round(x), Math.round(y)]
    const color = typeof paint === 'string' ? paint : paint(px, py)
    if (color && at(px, py) !== undefined) rows[py]![px] = color
  }
  const box = (x: number, y: number, w: number, h: number, paint: Paint) => {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, paint)
  }
  // An ellipse; `last` cuts it below a row, for a dome.
  const disc = (cx: number, cy: number, rx: number, ry: number, paint: Paint, last = height) => {
    for (let y = Math.floor(cy - ry); y <= Math.min(cy + ry, last); y++)
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
        if (((x - cx) / (rx + 0.3)) ** 2 + ((y - cy) / (ry + 0.3)) ** 2 <= 1) set(x, y, paint)
  }
  const polygon = (dots: readonly Dot[], paint: Paint) => {
    const ys = dots.map(([, y]) => y)
    for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
      const middle = y + 0.5
      const xs = dots
        .flatMap(([ax, ay], i) => {
          const [bx, by] = dots[(i + 1) % dots.length]!

          return ay <= middle === by <= middle ? [] : [ax + ((middle - ay) / (by - ay)) * (bx - ax)]
        })
        .sort((a, b) => a - b)
      for (let i = 0; i + 1 < xs.length; i += 2)
        for (let x = Math.round(xs[i]!); x < Math.round(xs[i + 1]!); x++) set(x, y, paint)
    }
  }
  const line = (x0: number, y0: number, x1: number, y1: number, paint: Paint, thickness = 1) => {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))
    for (let i = 0; i <= steps; i++)
      box(
        Math.round(x0 + ((x1 - x0) * i) / steps),
        Math.round(y0 + ((y1 - y0) * i) / steps),
        thickness,
        thickness,
        paint,
      )
  }

  // The rows from `top` to `bottom`, a path for each color. Colors go from the
  // most used to the least, so a run may pass under whatever comes later: far
  // fewer runs than drawing each pixel once.
  const paths = (top: number, bottom: number) => {
    const part = rows.slice(top, bottom)
    const uses = new Map<string, number>()
    for (const color of part.flat()) uses.set(color, (uses.get(color) ?? 0) + 1)
    const order = [...uses].sort((a, b) => b[1] - a[1]).map(([color]) => color)
    const rank = new Map(order.map((color, i) => [color, i]))

    const drawn = order.map((color, own) => {
      let d = ''
      let [penX, penY] = [0, 0]
      part.forEach((row, y) => {
        for (let x = 0; x < width; x++) {
          if (row[x] !== color) continue
          let end = x + 1
          for (let next = end; next < width && rank.get(row[next]!)! >= own; next++)
            if (row[next] === color) end = next + 1
          d += `m${x - penX} ${y - penY}h${end - x}`
          penX = end
          penY = y
          x = end - 1
        }
      })

      return `<path stroke="${color}" d="M0 0${d}"/>`
    })

    return `<g transform="translate(0 ${top + 0.5})">${drawn.join('')}</g>`
  }

  return { at, set, box, disc, polygon, line, roll, paths }
}
