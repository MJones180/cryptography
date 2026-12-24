/** AES-128 that records its state after every step. For teaching only: not constant-time. */
const xtime = (a: number) => ((a << 1) ^ (a & 0x80 ? 0x11b : 0)) & 0xff;

function gmul(a: number, b: number): number {
  let out = 0;
  for (; b; b >>= 1, a = xtime(a)) if (b & 1) out ^= a;
  return out;
}

const SBOX = Array.from({ length: 256 }, (_, v) => {
  let inv = 0;
  if (v) for (inv = 1; gmul(v, inv) !== 1; ) inv++;
  let out = 0x63;
  for (let i = 0; i < 5; i++) out ^= ((inv << i) | (inv >> (8 - i))) & 0xff;
  return out;
});

function expandKey(key: Uint8Array): number[][] {
  const words = Array.from({ length: 4 }, (_, i) => [...key.slice(i * 4, i * 4 + 4)]);
  let rcon = 1;
  for (let i = 4; i < 44; i++) {
    let t = [...words[i - 1]];
    if (i % 4 === 0) {
      t = [t[1], t[2], t[3], t[0]].map((b) => SBOX[b]);
      t[0] ^= rcon;
      rcon = xtime(rcon);
    }
    words.push(t.map((b, k) => b ^ words[i - 4][k]));
  }
  return Array.from({ length: 11 }, (_, r) => words.slice(r * 4, r * 4 + 4).flat());
}

export type AesOp = "Input" | "SubBytes" | "ShiftRows" | "MixColumns" | "AddRoundKey";
/** state is 16 bytes in column order: byte i sits at row i % 4, column floor(i / 4). */
export interface AesStep { round: number; op: AesOp; state: number[]; key?: number[] }

export function aesTrace(plain: Uint8Array, key: Uint8Array): AesStep[] {
  const keys = expandKey(key);
  let s = [...plain];
  const steps: AesStep[] = [{ round: 0, op: "Input", state: s }];
  const push = (round: number, op: AesOp, state: number[], key?: number[]) => steps.push({ round, op, state: (s = state), key });

  push(0, "AddRoundKey", s.map((b, i) => b ^ keys[0][i]), keys[0]);
  for (let r = 1; r <= 10; r++) {
    push(r, "SubBytes", s.map((b) => SBOX[b]));
    const sub = s;
    push(r, "ShiftRows", sub.map((_, i) => sub[(i + 4 * (i % 4)) % 16]));
    if (r < 10) {
      const m = s;
      push(r, "MixColumns", m.map((_, i) => {
        const c = i - (i % 4);
        const at = (k: number) => m[c + ((i + k) % 4)];
        return gmul(at(0), 2) ^ gmul(at(1), 3) ^ at(2) ^ at(3);
      }));
    }
    push(r, "AddRoundKey", s.map((b, i) => b ^ keys[r][i]), keys[r]);
  }
  return steps;
}
