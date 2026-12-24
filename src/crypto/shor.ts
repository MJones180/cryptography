import { gcd, modPow } from "./math";

/** Smallest r > 0 with a^r = 1 (mod n). This is the one part a quantum computer speeds up. */
export function period(a: number, n: number): number {
  let r = 1;
  for (let v = a % n; v !== 1; v = (v * a) % n) r++;
  return r;
}

/** The ordinary arithmetic that turns a period into factors, or the reason this `a` doesn't work. */
export function factorsFromPeriod(a: number, n: number, r: number): { half: number; factors: [number, number] } | "odd" | "minus one" {
  if (r % 2) return "odd";
  const half = modPow(a, r / 2, n);
  if (half === n - 1) return "minus one";
  return { half, factors: [gcd(half - 1, n), gcd(half + 1, n)] };
}
