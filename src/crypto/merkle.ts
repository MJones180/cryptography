import { sha256 } from "./sha256";

const join = (a: Uint8Array, b: Uint8Array) => {
  const out = new Uint8Array(a.length + b.length);
  out.set(a);
  out.set(b, a.length);
  return out;
};

/** levels[0] is the hashed leaves, the last level is [root]. Leaf count must be a power of two. */
export function merkleTree(leaves: Uint8Array[]): Uint8Array[][] {
  const levels = [leaves.map((l) => sha256(l))];
  while (levels[levels.length - 1].length > 1) {
    const prev = levels[levels.length - 1];
    levels.push(
      Array.from({ length: prev.length / 2 }, (_, i) => sha256(join(prev[2 * i], prev[2 * i + 1]))),
    );
  }
  return levels;
}

/** The sibling at each level: all a verifier needs besides the leaf. */
export const authPath = (levels: Uint8Array[][], index: number): Uint8Array[] =>
  levels.slice(0, -1).map((level, h) => level[(index >> h) ^ 1]);

/** Hashes computed on the way up, from the leaf hash to the claimed root. */
export function climb(leaf: Uint8Array, index: number, path: Uint8Array[]): Uint8Array[] {
  const out = [sha256(leaf)];
  path.forEach((sib, h) => {
    const cur = out[h];
    out.push(sha256((index >> h) & 1 ? join(sib, cur) : join(cur, sib)));
  });
  return out;
}
