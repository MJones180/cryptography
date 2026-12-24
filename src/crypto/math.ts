/** Small-number modular arithmetic. Every modulus here is tiny, so plain numbers never overflow. */
export const mod = (a: number, n: number): number => ((a % n) + n) % n;

export const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));

export function modPow(base: number, exp: number, n: number): number {
  let result = 1 % n;
  let b = mod(base, n);
  for (let e = exp; e > 0; e = Math.floor(e / 2)) {
    if (e % 2 === 1) result = (result * b) % n;
    b = (b * b) % n;
  }
  return result;
}

/** The square-and-multiply shortcut, written out: which squares are made and which get multiplied together. */
export function powSteps(base: number, exp: number, n: number): string[] {
  const squares: string[] = [];
  const used: number[] = [];
  let b = mod(base, n);
  let prev = b;
  for (let bit = 1; bit <= exp; bit *= 2) {
    squares.push(bit === 1 ? `${base}${sup(1)} → ${b}` : `${base}${sup(bit)} = ${prev} × ${prev} → ${b}`);
    if (Math.floor(exp / bit) % 2 === 1) used.push(b);
    prev = b;
    b = (b * b) % n;
  }
  return [
    `Square again and again, keeping the remainder mod ${n}:\n${squares.join("\n")}`,
    `Multiply those whose powers add up to ${exp}:\n${used.join(" × ")} → remainder ${modPow(base, exp, n)}`,
  ];
}

/** 12 -> "¹²" */
export const sup = (n: number): string => [...String(n)].map((d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[+d]).join("");

/** Modular inverse by the extended Euclidean algorithm. */
export function modInv(a: number, n: number): number {
  let [r0, r1, s0, s1] = [mod(a, n), n, 1, 0];
  while (r1 !== 0) {
    const q = Math.floor(r0 / r1);
    [r0, r1] = [r1, r0 - q * r1];
    [s0, s1] = [s1, s0 - q * s1];
  }
  if (r0 !== 1) throw new Error(`${a} has no inverse mod ${n}`);
  return mod(s0, n);
}
