import { gcd, modInv } from "./math";

export interface RsaKey { p: number; q: number; n: number; phi: number; e: number; d: number }

/** Textbook RSA key from two small primes, using the smallest workable odd e. */
export function rsaKey(p: number, q: number): RsaKey {
  const phi = (p - 1) * (q - 1);
  let e = 3;
  while (gcd(e, phi) !== 1) e += 2;
  return { p, q, n: p * q, phi, e, d: modInv(e, phi) };
}
