import { encode, locateError } from "./hamming";

/**
 * McEliece with a 7-bit Hamming code: the real recipe at a size that is trivially breakable.
 * The private key is the row mixing and the column order; the public key is the scrambled code.
 */
const MIX = [[1, 1, 0, 1], [1, 0, 1, 1], [0, 1, 1, 1], [1, 1, 1, 0]];
const ORDER = [3, 6, 0, 5, 1, 4, 2];

/** Adds up (mod 2) the rows picked out by the 1s in `bits`. */
const combine = (bits: readonly number[], rows: readonly (readonly number[])[]) =>
  rows[0].map((_, j) => bits.reduce((s, b, i) => s ^ (b & rows[i][j]), 0));

export const TIDY = [0, 1, 2, 3].map((i) => encode([0, 1, 2, 3].map((j) => +(i === j))));
export const SCRAMBLED = MIX.map((row) => combine(row, TIDY)).map((row) => ORDER.map((i) => row[i]));

/** `error` is the position Bob flips, or -1 for none. */
export function mcEncrypt(message: readonly number[], error: number) {
  const word = combine(message, SCRAMBLED);
  return { word, sent: word.map((b, i) => (i === error ? b ^ 1 : b)) };
}

export function mcDecrypt(sent: readonly number[]) {
  const unscrambled = sent.map((_, i) => sent[ORDER.indexOf(i)]);
  const at = locateError(unscrambled);
  const repaired = unscrambled.map((b, i) => (i === at ? b ^ 1 : b));
  // Undo the row mixing: only one of the 16 messages mixes to these data bits.
  const message = Array.from({ length: 16 }, (_, v) => [8, 4, 2, 1].map((bit) => +!!(v & bit)))
    .find((m) => combine(m, MIX).every((b, i) => b === repaired[i]))!;
  return { unscrambled, at, repaired, message };
}
