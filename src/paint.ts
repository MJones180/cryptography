/** Paint colors as [red, green, blue], for showing Diffie–Hellman as mixing. */
export type Paint = number[];

export const hue = (h: number): Paint => [0, 8, 4].map((k) => {
  const x = (k + h / 30) % 12;
  return 255 * (0.5 - 0.42 * Math.max(-1, Math.min(x - 3, 9 - x, 1)));
});
export const YELLOW = hue(50);

/** Average of [color, parts] pairs. */
export const mix = (...parts: [Paint, number][]): Paint => {
  const total = parts.reduce((t, [, n]) => t + n, 0);
  return [0, 1, 2].map((i) => parts.reduce((t, [c, n]) => t + c[i] * n, 0) / total);
};
export const hex = (c: Paint): string => `#${c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;
