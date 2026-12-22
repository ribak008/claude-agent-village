import type { AgentRow } from '../types'
import { cycle } from './draw'
import { trace, type Block } from './pixels'
import { moodOf, type Mood } from './places'

// The Claude pet, bare: each theme dresses it. 14 wide and 9 tall, feet at the
// bottom; what it wears may rise above its zero line.

export const part = (fill: string, ...all: Block[]) => `<path fill="${fill}" d="${trace(all)}"/>`

const EYES: Record<Mood, readonly Block[]> = {
  running: [
    [4, 2, 1, 2],
    [9, 2, 1, 2],
  ],
  waiting: [
    [3, 3, 2, 1],
    [9, 3, 2, 1],
  ],
  done: [
    [3, 3, 1, 1],
    [4, 2, 1, 1],
    [5, 3, 1, 1],
    [8, 3, 1, 1],
    [9, 2, 1, 1],
    [10, 3, 1, 1],
  ],
  failed: [3, 8].flatMap(
    x =>
      [
        [x, 2, 1, 1],
        [x + 2, 2, 1, 1],
        [x + 1, 3, 1, 1],
        [x, 4, 1, 1],
        [x + 2, 4, 1, 1],
      ] as const,
  ),
}

const stride = (fill: string, feet: readonly number[], turns: string) =>
  `<path fill="${fill}" d="${trace(feet.map(x => [x, 8, 1, 1] as const))}">${cycle('opacity', turns, 0.3)}</path>`

export function body(mood: Mood, isWalking: boolean) {
  const [skin, shade] = mood === 'failed' ? ['#a0525a', '#7a3a46'] : ['#d97757', '#b85c3f']

  return (
    part(skin, [2, 0, 10, 6], [0, 3, 2, 2], [12, 3, 2, 2]) +
    part(shade, [2, 6, 10, 1], ...[3, 5, 8, 10].map((x): Block => [x, 7, 1, isWalking ? 1 : 2])) +
    // On the way, two feet are down and two are up, by turns.
    (isWalking ? stride(shade, [3, 8], '1;0') + stride(shade, [5, 10], '0;1') : '') +
    part('#160b12', ...EYES[mood])
  )
}

// What a pet wears for its look, a number from 0 to `looks` less one. It may
// differ on duty, when the agent runs, and off it.
export type Wardrobe = { looks: number; wear: (look: number, isOnDuty: boolean) => string }

// The pet on its own, for the agent's card.
export const portraitOf =
  ({ looks, wear }: Wardrobe) =>
  (row: AgentRow, index: number) => {
    const mood = moodOf(row.status)

    return (
      '<svg xmlns="http://www.w3.org/2000/svg" width="42" height="39" viewBox="0 -4 14 13" shape-rendering="crispEdges">' +
      `${body(mood, false)}${wear(Math.max(index, 0) % looks, mood === 'running')}</svg>`
    )
  }
