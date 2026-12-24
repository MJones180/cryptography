import { modPow } from "./math";

/** Smallest g whose powers reach every value 1..p-1. */
export function primitiveRoot(p: number): number {
  const factors: number[] = [];
  let rest = p - 1;
  for (let f = 2; f <= rest; f++) {
    if (rest % f === 0) factors.push(f);
    while (rest % f === 0) rest /= f;
  }
  for (let g = 2; g < p; g++) {
    if (factors.every((f) => modPow(g, (p - 1) / f, p) !== 1)) return g;
  }
  throw new Error(`no primitive root for ${p}`);
}
