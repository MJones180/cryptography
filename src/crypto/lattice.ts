import { mod, modInv } from "./math";

export type Vec = readonly [number, number];
export type Basis = readonly [Vec, Vec];

export const combine = ([u, v]: Basis, i: number, j: number): Vec => [
  i * u[0] + j * v[0],
  i * u[1] + j * v[1],
];

/** Babai rounding: write t in the basis, round each coordinate, map back. */
export function babai(basis: Basis, t: Vec): { coeffs: Vec; point: Vec } {
  const [u, v] = basis;
  const det = u[0] * v[1] - u[1] * v[0];
  const i = Math.round((t[0] * v[1] - t[1] * v[0]) / det);
  const j = Math.round((u[0] * t[1] - u[1] * t[0]) / det);
  return { coeffs: [i, j], point: combine(basis, i, j) };
}

/** Lagrange–Gauss reduction. Each entry is the basis after subtracting `times` copies of the shorter vector from the longer. */
export function reduceBasis(basis: Basis): { basis: Basis; times: number }[] {
  const len = (v: Vec) => v[0] ** 2 + v[1] ** 2;
  const sort = ([a, b]: Basis): Basis => (len(a) <= len(b) ? [a, b] : [b, a]);
  const steps = [{ basis: sort(basis), times: 0 }];
  for (;;) {
    const [u, v] = steps.at(-1)!.basis;
    const times = Math.round((u[0] * v[0] + u[1] * v[1]) / len(u));
    if (!times) return steps;
    steps.push({ basis: sort([u, [v[0] - times * u[0], v[1] - times * u[1]]]), times });
  }
}

/** b = A s + e (mod q) */
export const lwe = (A: number[][], s: number[], e: number[], q: number): number[] =>
  A.map((row, i) => mod(row.reduce((sum, a, j) => sum + a * s[j], 0) + e[i], q));

/** Solve the square system A x = b (mod prime q); null if A is singular. */
export function solveMod(A: number[][], b: number[], q: number): number[] | null {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    const pivot = M.findIndex((row, r) => r >= c && row[c] !== 0);
    if (pivot < 0) return null;
    [M[c], M[pivot]] = [M[pivot], M[c]];
    const inv = modInv(M[c][c], q);
    M[c] = M[c].map((v) => mod(v * inv, q));
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r][c];
      M[r] = M[r].map((v, k) => mod(v - f * M[c][k], q));
    }
  }
  return M.map((row) => row[n]);
}

/** Encrypt one bit by adding up some of the public equations and hiding bit * q/2 in the total. */
export function lweEncrypt(A: number[][], b: number[], rows: number[], bit: number, q: number) {
  return {
    u: A[0].map((_, j) => mod(rows.reduce((sum, i) => sum + A[i][j], 0), q)),
    v: mod(rows.reduce((sum, i) => sum + b[i], 0) + bit * Math.floor(q / 2), q),
  };
}

/** Subtract u.s. What is left is near 0 for a zero bit and near q/2 for a one bit. */
export function lweDecrypt(u: number[], v: number, s: number[], q: number) {
  const left = mod(v - u.reduce((sum, x, j) => sum + x * s[j], 0), q);
  return { left, bit: left > q / 4 && left < (3 * q) / 4 ? 1 : 0 };
}
