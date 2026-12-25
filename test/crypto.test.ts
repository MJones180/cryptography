import { createCipheriv, createHash, randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { aesTrace } from "../src/crypto/aes";
import { primitiveRoot } from "../src/crypto/dh";
import { addReal, curvePoints, multiples } from "../src/crypto/ecc";
import { CAPTIONS } from "../src/captions";
import { missingGlyphs, storyIds } from "../src/story";
import { LEVELS } from "../src/levels";
import { acronymsIn } from "../src/glossary";
import { encode, locateError } from "../src/crypto/hamming";
import { lamportPublic, lamportSecrets, lamportSign, lamportVerify } from "../src/crypto/lamport";
import { babai, lwe, lweDecrypt, lweEncrypt, reduceBasis, solveMod, type Basis } from "../src/crypto/lattice";
import { mcDecrypt, mcEncrypt } from "../src/crypto/mceliece";
import { gcd, modPow, powSteps } from "../src/crypto/math";
import { authPath, climb, merkleTree } from "../src/crypto/merkle";
import { factorsFromPeriod, period } from "../src/crypto/shor";
import { rsaKey } from "../src/crypto/rsa";
import { sha256, toHex, utf8 } from "../src/crypto/sha256";

describe("real algorithms match Node's crypto", () => {
  it("SHA-256, across padding boundaries", () => {
    for (const len of [0, 1, 55, 56, 63, 64, 65, 200]) {
      const m = randomBytes(len);
      expect(toHex(sha256(m))).toBe(createHash("sha256").update(m).digest("hex"));
    }
  });
  it("AES-128", () => {
    for (let i = 0; i < 20; i++) {
      const [key, pt] = [randomBytes(16), randomBytes(16)];
      const c = createCipheriv("aes-128-ecb", key, null).setAutoPadding(false);
      expect(toHex(aesTrace(pt, key).at(-1)!.state)).toBe(c.update(pt).toString("hex"));
    }
  });
});

describe("toy algorithms", () => {
  it("RSA round-trips every message", () => {
    for (const [p, q] of [[3, 11], [5, 11], [7, 11], [7, 13], [5, 17], [11, 13]]) {
      const k = rsaKey(p, q);
      for (let m = 0; m < k.n; m++) expect(modPow(modPow(m, k.e, k.n), k.d, k.n)).toBe(m);
    }
  });
  it("primitive roots generate everything", () => {
    for (const p of [23, 47, 101, 199]) {
      const g = primitiveRoot(p);
      expect(new Set(Array.from({ length: p - 1 }, (_, x) => modPow(g, x + 1, p))).size).toBe(p - 1);
    }
  });
  it("curve multiples stay on the curve and form a group", () => {
    const curve = { a: 2, b: 3, p: 97 };
    const pts = curvePoints(curve);
    for (const G of pts) {
      const ms = multiples(G, curve);
      expect((pts.length + 1) % (ms.length + 1)).toBe(0);
      for (const m of ms) expect(pts).toContainEqual(m);
    }
  });
  it("real addition stays on the curve", () => {
    const P = { x: -1, y: Math.sqrt(3) };
    const R = addReal(addReal(P, P, -2), P, -2)!;
    expect(R.y ** 2).toBeCloseTo(R.x ** 3 - 2 * R.x + 2, 6);
  });
  it("good lattice basis recovers small noise; noiseless LWE is solvable", () => {
    const good: Basis = [[4, 1], [-1, 3]];
    expect(babai(good, [3.4, 4.5]).point).toEqual([3, 4]);
    const A = [[1, 2], [3, 5]];
    expect(solveMod(A, lwe(A, [7, 11], [0, 0], 97), 97)).toEqual([7, 11]);
  });
  it("LWE decrypts every bit from every choice of rows, with small errors", () => {
    const A = [[14, 83, 5, 61], [72, 9, 44, 30], [21, 56, 90, 3], [67, 38, 12, 79], [8, 95, 27, 50], [41, 19, 63, 88]];
    const s = [23, 7, 58, 91];
    for (const size of [0, 1, 2, 3]) {
      const b = lwe(A, s, [1, -1, 2, 0, -2, 1].map((v) => v * size), 97);
      for (let mask = 1; mask < 64; mask++)
        for (const bit of [0, 1]) {
          const { u, v } = lweEncrypt(A, b, [0, 1, 2, 3, 4, 5].filter((i) => (mask >> i) & 1), bit, 97);
          expect(lweDecrypt(u, v, s, 97).bit).toBe(bit);
        }
    }
  });
  it("Lamport signatures verify only the signed message", () => {
    const sk = lamportSecrets(4);
    const sig = lamportSign(sk, [1, 0, 1, 1]);
    expect(lamportVerify(lamportPublic(sk), [1, 0, 1, 1], sig)).toBe(true);
    expect(lamportVerify(lamportPublic(sk), [1, 0, 1, 0], sig)).toBe(false);
  });
  it("written-out powers end on the right answer", () => {
    for (let e = 1; e < 60; e++) expect(powSteps(9, e, 77)[1]).toMatch(new RegExp(` ${modPow(9, e, 77)}$`));
  });
  it("Hamming locates every single-bit error", () => {
    for (let v = 0; v < 16; v++) {
      const word = encode([v >> 3, v >> 2, v >> 1, v].map((b) => b & 1));
      expect(locateError(word)).toBe(-1);
      for (let i = 0; i < 7; i++) expect(locateError(word.map((b, j) => (j === i ? b ^ 1 : b)))).toBe(i);
    }
  });
  it("Merkle paths verify, and tampering breaks them", () => {
    const leaves = Array.from({ length: 8 }, (_, i) => utf8(`key ${i}`));
    const t = merkleTree(leaves);
    leaves.forEach((l, i) => {
      expect(climb(l, i, authPath(t, i)).at(-1)).toEqual(t[3][0]);
      expect(climb(utf8("forged"), i, authPath(t, i)).at(-1)).not.toEqual(t[3][0]);
    });
  });
});

describe("factoring from a period", () => {
  it("gives the real factors whenever it doesn't ask for another try", () => {
    for (const n of [15, 21, 33, 35, 55, 77]) {
      let worked = 0;
      for (let a = 2; a < n - 1; a++) {
        if (gcd(a, n) !== 1) continue;
        const r = period(a, n);
        expect(modPow(a, r, n)).toBe(1);
        const found = factorsFromPeriod(a, n, r);
        if (typeof found === "string") continue;
        expect(found.factors[0] * found.factors[1]).toBe(n);
        expect(Math.min(...found.factors)).toBeGreaterThan(1);
        worked++;
      }
      expect(worked).toBeGreaterThan(0);
    }
  });
});

describe("McEliece on a 7-bit code", () => {
  it("recovers every message whichever bit is damaged", () => {
    for (let v = 0; v < 16; v++) {
      const m = [8, 4, 2, 1].map((b) => +!!(v & b));
      for (let e = -1; e < 7; e++) expect(mcDecrypt(mcEncrypt(m, e).sent).message).toEqual(m);
    }
  });
});

describe("basis reduction", () => {
  it("keeps the same lattice and ends on the shortest vectors", () => {
    const steps = reduceBasis([[17, 14], [27, 23]]);
    for (const { basis: [u, v] } of steps) expect(Math.abs(u[0] * v[1] - u[1] * v[0])).toBe(13);
    const lengths = steps.at(-1)!.basis.map(([x, y]) => x * x + y * y);
    expect(lengths).toEqual([10, 17]);
  });
});

describe("reading levels", () => {
  it("explains every step at both levels, with no notation in the simple text", () => {
    expect(Object.keys(LEVELS).sort()).toEqual(Object.keys(CAPTIONS).sort());
    expect(storyIds.sort()).toEqual(Object.keys(CAPTIONS).sort());
    expect(missingGlyphs()).toEqual([]);
    for (const [id, { like, lock, steps }] of Object.entries(LEVELS)) {
      expect(steps.length, id).toBe(CAPTIONS[id].length);
      for (const text of [like, lock, ...steps.flatMap(([what, why]) => [what, why])]) expect(text).not.toMatch(/[\^=φ×⊕√]|\bmod\b/);
    }
  });
});

describe("acronyms", () => {
  it("finds whole names only, longest first", () => {
    expect(acronymsIn("ECDSA, ML-KEM-768 and SHA-256 over VPNs; not DSAX")).toEqual(["ECDSA", "ML-KEM", "SHA", "VPN"]);
  });
});
