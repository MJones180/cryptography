const isPrime = (n: number) => {
  for (let i = 2; i * i <= n; i++) if (n % i === 0) return false;
  return true;
};
const PRIMES: number[] = [];
for (let n = 2; PRIMES.length < 64; n++) if (isPrime(n)) PRIMES.push(n);

/** First 32 bits of the fractional part. */
const frac = (x: number) => Math.floor((x - Math.floor(x)) * 2 ** 32) >>> 0;
const K = PRIMES.map((p) => frac(Math.cbrt(p)));
const IV = PRIMES.slice(0, 8).map((p) => frac(Math.sqrt(p)));

const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

/** Message, then a single 1 bit, then zeros, then the length in bits: always a multiple of 64 bytes. */
export function pad(msg: Uint8Array): Uint8Array {
  const padded = new Uint8Array(Math.ceil((msg.length + 9) / 64) * 64);
  padded.set(msg);
  padded[msg.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(padded.length - 8, Math.floor(msg.length / 2 ** 29));
  view.setUint32(padded.length - 4, (msg.length * 8) >>> 0);
  return padded;
}

/** SHA-256. Fewer than 64 rounds gives the weakened version used to show the avalanche. `trace` receives the eight working values before each round and after the last. */
export function sha256(msg: Uint8Array, rounds = 64, trace?: (regs: number[]) => void): Uint8Array {
  const padded = pad(msg);
  const view = new DataView(padded.buffer);

  const h = [...IV];
  for (let off = 0; off < padded.length; off += 64) {
    const w: number[] = [];
    for (let i = 0; i < 64; i++) {
      if (i < 16) {
        w.push(view.getUint32(off + i * 4));
        continue;
      }
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w.push((w[i - 16] + s0 + w[i - 7] + s1) >>> 0);
    }
    let [a, b, c, d, e, f, g, hh] = h;
    trace?.([...h]);
    for (let i = 0; i < rounds; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const t1 = (hh + S1 + ((e & f) ^ (~e & g)) + K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const t2 = (S0 + ((a & b) ^ (a & c) ^ (b & c))) >>> 0;
      [hh, g, f, e, d, c, b, a] = [g, f, e, (d + t1) >>> 0, c, b, a, (t1 + t2) >>> 0];
      trace?.([a, b, c, d, e, f, g, hh]);
    }
    [a, b, c, d, e, f, g, hh].forEach((v, i) => (h[i] = (h[i] + v) >>> 0));
  }
  const out = new Uint8Array(32);
  h.forEach((v, i) => new DataView(out.buffer).setUint32(i * 4, v));
  return out;
}

export const utf8 = (s: string): Uint8Array => new TextEncoder().encode(s);
export const toHex = (b: Iterable<number>): string =>
  Array.from(b, (v) => v.toString(16).padStart(2, "0")).join("");
export const toBits = (b: Uint8Array): number[] =>
  Array.from(b).flatMap((v) => Array.from({ length: 8 }, (_, i) => (v >> (7 - i)) & 1));
