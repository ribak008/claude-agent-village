// Small tools for art that is drawn in code.

export type Block = readonly [x: number, y: number, w: number, h: number]
export const trace = (blocks: readonly Block[]) => blocks.map(([x, y, w, h]) => `M${x} ${y}h${w}v${h}h-${w}z`).join('')

// The same numbers every time, so a scene does not change between redraws.
export function dice(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647

    return seed / 2147483647
  }
}

export const range = (from: number, to: number, step: number) =>
  Array.from({ length: Math.max(0, Math.ceil((to - from) / step)) }, (_, i) => from + i * step)
