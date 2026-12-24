/**
 * Hamming(7,4). Bits are ordered d1 d2 d3 d4 p1 p2 p3.
 * Each parity check covers four bits whose sum must be even.
 */
export const CHECKS: readonly (readonly number[])[] = [
  [0, 1, 3, 4],
  [0, 2, 3, 5],
  [1, 2, 3, 6],
];

export function encode(data: readonly number[]): number[] {
  const [a, b, c, d] = data;
  return [a, b, c, d, a ^ b ^ d, a ^ c ^ d, b ^ c ^ d];
}

export const syndrome = (word: readonly number[]): number[] =>
  CHECKS.map((check) => check.reduce((s, i) => s ^ word[i], 0));

/** Index of the single bit that explains the failed checks, or -1 if none failed. */
export function locateError(word: readonly number[]): number {
  const s = syndrome(word);
  if (s.every((v) => v === 0)) return -1;
  return word.findIndex((_, bit) => CHECKS.every((c, i) => c.includes(bit) === (s[i] === 1)));
}
