import { trace, type Block } from './pixels'

// Five by five letters: a pane loads no web font, so the signs carry their own.
const LETTERS: Record<string, string> = {
  A: '01110 10001 11111 10001 10001',
  B: '11110 10001 11110 10001 11110',
  C: '01111 10000 10000 10000 01111',
  D: '11110 10001 10001 10001 11110',
  E: '11111 10000 11110 10000 11111',
  F: '11111 10000 11110 10000 10000',
  G: '01111 10000 10011 10001 01111',
  H: '10001 10001 11111 10001 10001',
  I: '111 010 010 010 111',
  J: '00111 00010 00010 10010 01100',
  K: '10001 10010 11100 10010 10001',
  L: '10000 10000 10000 10000 11111',
  M: '10001 11011 10101 10001 10001',
  N: '10001 11001 10101 10011 10001',
  O: '01110 10001 10001 10001 01110',
  P: '11110 10001 11110 10000 10000',
  R: '11110 10001 11110 10010 10001',
  S: '01111 10000 01110 00001 11110',
  T: '11111 00100 00100 00100 00100',
  U: '10001 10001 10001 10001 01110',
  V: '10001 10001 10001 01010 00100',
  W: '10001 10001 10101 11011 10001',
  Y: '10001 01010 00100 00100 00100',
  Z: '11111 00010 00100 01000 11111',
  ' ': '00',
}

export const hasLetters = (text: string) => [...text.toUpperCase()].every(letter => letter in LETTERS)

export function lettering(text: string) {
  const dots: Block[] = []
  let x = 0
  for (const letter of text.toUpperCase()) {
    const lines = (LETTERS[letter] ?? LETTERS[' ']!).split(' ')
    // A blank has no line to split; it only takes room.
    const lit = letter === ' ' ? [] : lines
    lit.forEach((line, y) => [...line].forEach((dot, i) => dot === '1' && dots.push([x + i, y, 1, 1])))
    x += (letter === ' ' ? 2 : lines[0]!.length) + 1
  }

  return { width: x - 1, path: trace(dots) }
}
