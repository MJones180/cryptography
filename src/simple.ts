import { hex, type Paint } from "./paint";
import { glyph } from "./story";
import { dot, el, line, svg, text, type Role } from "./ui";

/** Step pictures for the simple level: objects instead of notation. */

export interface Tile { art: string; value?: string | number; note: string; role?: Role }

/** Tiles joined by arrows. An array is a group with no arrows inside it. */
export function flow(title: string, ...parts: (Tile | Tile[])[]): HTMLElement {
  const box = el("div", "lane");
  if (title) box.append(el("h4", "", title));
  const row = el("div", "flow");
  parts.forEach((part, i) => {
    if (i) row.append(glyph("arrow"));
    for (const t of [part].flat()) {
      const tile = el("div", `tile ${t.role ?? ""}`);
      tile.append(glyph(t.art), el("b", "", String(t.value ?? "")), el("span", "", t.note));
      row.append(tile);
    }
  });
  box.append(row);
  return box;
}

/** Cookies shared between people. A prime always leaves some over. */
export function cookies(count: number, people: number): HTMLElement {
  const [each, left] = [Math.floor(count / people), count % people];
  const row = el("div", "share");
  const plates = el("div", "plates");
  const heap = (n: number, cls: string) => {
    const plate = el("i", cls);
    plate.append(...Array.from({ length: n }, () => el("u")));
    return plate;
  };
  plates.append(...Array.from({ length: people }, () => heap(each, "")));
  if (left) plates.append(heap(left, "left"));
  row.append(el("b", "", `for ${people} people`), plates, el("span", "", left ? `✗ ${left} left over` : "✓ fair"));
  return row;
}

/** p rows of q dots, with the two sides marked secret and the total public. */
export function sides(w: number, p: number, q: number): string {
  const size = Math.min((w - 70) / q, 300 / p, 40);
  const [x0, y0] = [(w - size * q) / 2 + 20, 50];
  let s = "";
  for (let r = 0; r < p; r++) for (let c = 0; c < q; c++) s += dot(x0 + (c + 0.5) * size, y0 + (r + 0.5) * size, size * 0.38, "fill public");
  s += line(x0, y0 - 10, x0 + q * size, y0 - 10, "stroke secret") + line(x0 - 12, y0, x0 - 12, y0 + p * size, "stroke secret");
  s += text(x0 + (q * size) / 2, y0 - 22, q, "big") + text(x0 - 36, y0 + (p * size) / 2 + 9, p, "big");
  const bottom = y0 + p * size;
  s += text(x0 + (q * size) / 2, bottom + 42, `${p * q} dots in total`, "big fit");
  return svg(w, bottom + 58, `${p} rows of ${q} dots, ${p * q} in total`, s);
}

/** Neighboring messages on top, and the far-apart places they are locked to below. */
export function scatter(w: number, n: number, m: number, lock: (m: number) => number): string {
  const X = (v: number) => 14 + (v / (n - 1)) * (w - 28);
  const first = Math.min(Math.max(m - 2, 0), n - 5);
  let s = text(14, 22, "messages next to each other…", "mid", "start");
  for (let i = 0; i < n; i++) s += dot(X(i), 62, 2.5, "node") + dot(X(i), 190, 2.5, "node");
  for (let i = first; i < first + 5; i++) if (i !== m) s += line(X(i), 62, X(lock(i)), 190, "faint strong") + dot(X(i), 62, 5, "node") + dot(X(lock(i)), 190, 5, "node");
  s += line(X(m), 62, X(lock(m)), 190, "stroke public") + dot(X(m), 62, 8, "fill result") + dot(X(lock(m)), 190, 8, "fill public");
  s += text(14, 230, "…are locked to places far apart", "mid", "start");
  return svg(w, 244, `Message ${m} is locked to ${lock(m)}, and its neighbors land elsewhere`, s);
}

export type Pot = [label: string, color: Paint];

/** Who holds which paint. */
export function pots(alice: Pot[], everyone: Pot[], bob: Pot[]): HTMLElement {
  const box = el("div", "who pots");
  for (const [name, role, list] of [["Only Alice", "secret", alice], ["Everyone", "public", everyone], ["Only Bob", "secret", bob]] as const) {
    const col = el("div", role);
    col.append(el("h4", "", name));
    for (const [label, c] of list) {
      const pot = el("figure");
      pot.append(glyph(`pot ${hex(c)}`), el("figcaption", "", label));
      col.append(pot);
    }
    if (!list.length) col.append(el("p", "", "nothing yet"));
    box.append(col);
  }
  return box;
}

/** A round dial. `was` adds a dashed hand and shades the gap between the two. */
export function dial(value: number, max: number, was = value): string {
  const at = (v: number, r: number) => {
    const a = (v / max) * 2 * Math.PI;
    return [50 + r * Math.sin(a), 50 - r * Math.cos(a)] as const;
  };
  // The short way round, so a hand that passes the top shades a sliver and not the whole dial.
  const gap = ((value - was + max * 1.5) % max) - max / 2;
  const [[x, y], [px, py]] = [at(value, 36), at(was, 44)];
  let s = `<circle cx="50" cy="50" r="46" class="face"/>`;
  for (let i = 0; i < 12; i++) s += line(...at((i * max) / 12, 40), ...at((i * max) / 12, 45), "axis");
  if (gap) s += `<path class="fill secret" d="M50 50L${px} ${py}A44 44 0 0 ${gap > 0 ? 1 : 0} ${at(value, 44).join(" ")}Z"/>` + line(50, 50, px, py, "axis dash");
  s += line(50, 50, x, y, "stroke public") + `<circle cx="50" cy="50" r="5" class="fill public"/>`;
  return `<svg class="dial" viewBox="0 0 100 100" role="img" aria-label="Dial">${s}</svg>`;
}

/** Clues: how much of each secret number goes in, and where the dial ends up. */
export function clues(recipes: number[][], values: number[], exact: number[], max: number, names = recipes.map((_, i) => `Clue ${i + 1}`)): HTMLElement {
  const box = el("div", "clues");
  recipes.forEach((recipe, i) => {
    const card = el("div");
    const bars = el("div", "recipe");
    bars.append(...recipe.map((v) => {
      const bar = el("i");
      bar.style.height = `${10 + (v / max) * 62}px`;
      return bar;
    }));
    card.innerHTML = dial(values[i], max, exact[i]);
    card.prepend(el("b", "", names[i]), bars);
    box.append(card);
  });
  return box;
}

/** Dials side by side with a label under each. */
export function dials(...items: [label: string, value: number, max: number][]): HTMLElement {
  const box = el("div", "dials");
  items.forEach(([label, value, max], i) => {
    if (i) box.append(glyph("arrow"));
    const fig = el("figure");
    fig.innerHTML = dial(value, max);
    fig.append(el("figcaption", "", label));
    box.append(fig);
  });
  return box;
}

/** A byte as a shade, so that scrambling can be seen without reading codes. */
const shade = (v: number, secret: boolean) => {
  const p = (v / 255) * 100;
  if (secret) return `color-mix(in srgb, var(--secret) ${25 + p * 0.75}%, var(--bg))`;
  return p < 50 ? `color-mix(in srgb, var(--primary-1) ${p * 2}%, var(--dark-1))` : `color-mix(in srgb, var(--light-2) ${(p - 50) * 1.7}%, var(--primary-1))`;
};

export interface Look { letters?: string[]; secret?: boolean; mark?: (i: number) => boolean; role?: (i: number) => string; wide?: boolean }

/** A block of tiles. Each one is a byte: a letter while it can still be read, a shade once it can't. */
export function mosaic(values: number[], cols: number, title = "", look: Look = {}): HTMLElement {
  const fig = el("figure", `mosaic${look.wide ? " wide" : ""}`);
  const box = el("div");
  box.style.setProperty("--cols", String(cols));
  values.forEach((v, i) => {
    const cell = el("span", `${look.role?.(i) ?? ""}${look.mark?.(i) ? " mark" : ""}`, look.letters?.[i] ?? "");
    if (look.letters) cell.classList.add(look.secret ? "code-letter" : "letter");
    else if (!look.role) cell.style.background = shade(v, !!look.secret);
    box.append(cell);
  });
  fig.append(box);
  if (title) fig.append(el("figcaption", "", title));
  return fig;
}

/** Pictures in a row. "arrow" and "plus" stand for the signs between them. */
export function sequence(...parts: (HTMLElement | "arrow" | "plus")[]): HTMLElement {
  const row = el("div", "sequence");
  row.append(...parts.map((p) => (typeof p === "string" ? glyph(p) : p)));
  return row;
}

export interface Envelope { open: boolean; print?: Uint8Array; ok?: boolean }

/** A yes and a no envelope for every question. Sealed ones are secret; opened ones aren't any more. */
export function envelopes(rows: [name: string, list: Envelope[]][]): HTMLElement {
  const box = el("div", "envelopes");
  box.append(el("span"), ...rows[0][1].map((_, i) => el("b", "", String(i + 1))));
  for (const [name, list] of rows) {
    box.append(el("b", "", name));
    for (const { open, print, ok } of list) {
      const cell = el("div", open ? "opened" : "");
      cell.append(glyph(open ? "opened public" : "letter secret"));
      if (print) cell.append(mosaic([...print.slice(0, 4)], 4));
      if (ok) cell.append(el("i", "", "✓"));
      box.append(cell);
    }
  }
  return box;
}
