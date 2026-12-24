import { mod, modInv } from "./math";

export interface Point { x: number; y: number }
/** null is the point at infinity, the group's zero. */
export type MaybePoint = Point | null;

export interface FiniteCurve { a: number; b: number; p: number }

export function addMod(P: MaybePoint, Q: MaybePoint, { a, p }: FiniteCurve): MaybePoint {
  if (!P) return Q;
  if (!Q) return P;
  if (P.x === Q.x && mod(P.y + Q.y, p) === 0) return null;
  const slope =
    P.x === Q.x
      ? mod((3 * P.x * P.x + a) * modInv(2 * P.y, p), p)
      : mod((Q.y - P.y) * modInv(Q.x - P.x, p), p);
  const x = mod(slope * slope - P.x - Q.x, p);
  return { x, y: mod(slope * (P.x - x) - P.y, p) };
}

export function curvePoints({ a, b, p }: FiniteCurve): Point[] {
  const out: Point[] = [];
  for (let x = 0; x < p; x++)
    for (let y = 0; y < p; y++) if (mod(y * y - x * x * x - a * x - b, p) === 0) out.push({ x, y });
  return out;
}

/** [G, 2G, 3G, ...] stopping before the point at infinity. Length + 1 is the order of G. */
export function multiples(G: Point, curve: FiniteCurve): Point[] {
  const out: Point[] = [];
  for (let P: MaybePoint = G; P; P = addMod(P, G, curve)) out.push(P);
  return out;
}

/** Chord-and-tangent addition on y^2 = x^3 + ax + b over the real numbers. */
export function addReal(P: MaybePoint, Q: MaybePoint, a: number): MaybePoint {
  if (!P) return Q;
  if (!Q) return P;
  const same = Math.abs(P.x - Q.x) < 1e-9;
  if (same && Math.abs(P.y + Q.y) < 1e-9) return null;
  const slope = same ? (3 * P.x * P.x + a) / (2 * P.y) : (Q.y - P.y) / (Q.x - P.x);
  const x = slope * slope - P.x - Q.x;
  return { x, y: slope * (P.x - x) - P.y };
}
