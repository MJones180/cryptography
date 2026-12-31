import { fill } from "./glossary";
import { SIMPLE_LABELS } from "./levels";

/** One stage of an algorithm. `math` holds the working with the current numbers. */
export interface Step {
  title: string;
  /** One sentence, shown beside the picture. */
  quick: string;
  math: string[];
  /** The longer explanation, one string per paragraph. */
  detail: string[];
}

/** What a visualization gets to work with. */
export interface Ctx {
  stage: HTMLElement;
  controls: HTMLElement;
  /** The step on show, counting from 1. */
  readonly step: number;
  goTo(step: number): void;
  /**
   * Registers the draw function: it paints the current step and returns the text of every step.
   * It reruns on resize and step changes. Returns a "redraw now" function.
   */
  onDraw(draw: (width: number) => Step[]): () => void;
  onCleanup(fn: () => void): void;
}

export interface Viz {
  id: string;
  name: string;
  /** What the name or its acronym stands for. */
  full: string;
  group: "Used everywhere" | "New and growing" | "Less common";
  /** What it's for, shown under the name in the menu. */
  job: string;
  /** Hides the public / secret / result key when the picture has no secrets. */
  noSecrets?: boolean;
  /** Steps where the colors mean something else, which the caption explains instead. */
  ownColors?: { simple?: number[]; advanced?: number[] };
  /** The quick explanation. */
  quick: string;
  facts: { used: string; lock: string; quantum: string };
  more: { title: string; text: string; /** Shown at the advanced level only. */ advanced?: boolean; /** A page to read next: [id, label]. */ link?: [string, string] }[];
  mount(ctx: Ctx): void;
}

export const el = (tag: string, cls = "", text = ""): HTMLElement => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  node.textContent = text;
  return node;
};

/** Like `el`, with readable exponents and explained acronyms. */
export const rich = (tag: string, cls: string, text: string): HTMLElement => fill(el(tag, cls), text);

/** A table that stacks into labelled rows on phones. */
export function table(cls: string, rows: string[][], head: string[]): HTMLElement {
  const node = el("table", cls);
  [head, ...rows].forEach((cells, r) => {
    const tr = el("tr");
    tr.append(...cells.map((c, i) => {
      const cell = rich(r && i ? "td" : "th", "", c);
      cell.dataset.label = head[i];
      return cell;
    }));
    node.append(tr);
  });
  return node;
}

/** A labelled slider outside the picture panel. */
export function plainSlider(box: HTMLElement, label: string, min: number, max: number, value: number, onChange: () => void, format = String as (v: number) => string): HTMLInputElement {
  const wrap = el("div", "field");
  const lab = el("label", "", label) as HTMLLabelElement;
  const input = document.createElement("input");
  input.type = "range";
  input.id = lab.htmlFor = `control-${++uid}`;
  Object.assign(input, { min: String(min), max: String(max), value: String(value) });
  const out = el("output", "", format(value));
  bothLabels(lab, label);
  input.addEventListener("input", () => {
    out.textContent = format(input.valueAsNumber);
    onChange();
  });
  wrap.append(lab, input, out);
  box.append(wrap);
  return input;
}

/** Shows the plain-words version of a label at the simple level, if it has one. */
export function bothLabels(lab: HTMLElement, label: string): void {
  if (SIMPLE_LABELS[label]) lab.replaceChildren(el("span", "plain", SIMPLE_LABELS[label]), el("span", "adv", label));
}

let uid = 0;
function field(ctx: Ctx, label: string, input: HTMLElement): HTMLElement {
  const wrap = el("div", "field");
  const lab = el("label", "", label) as HTMLLabelElement;
  bothLabels(lab, label);
  input.id = lab.htmlFor = `control-${++uid}`;
  wrap.append(lab, input);
  ctx.controls.append(wrap);
  return wrap;
}

export interface Slider { value: number; setMax(max: number): void; show(on: boolean): void }

export function slider(
  ctx: Ctx,
  o: { label: string; min: number; max: number; value: number; step?: number; play?: number; format?: (v: number) => string },
  onChange: () => void,
): Slider {
  const input = document.createElement("input");
  input.type = "range";
  input.min = String(o.min);
  input.max = String(o.max);
  input.step = String(o.step ?? 1);
  input.value = String(o.value);
  const wrap = field(ctx, o.label, input);
  const out = el("output");
  wrap.append(out);
  const show = () => {
    out.textContent = o.format ? o.format(input.valueAsNumber) : input.value;
  };
  const set = (v: number) => {
    input.valueAsNumber = v;
    show();
  };
  input.addEventListener("input", () => {
    show();
    onChange();
  });
  show();

  if (o.play) {
    const btn = el("button", "play", "Play");
    let timer = 0;
    const stop = () => {
      clearInterval(timer);
      timer = 0;
      btn.textContent = "Play";
    };
    btn.addEventListener("click", () => {
      if (timer) return stop();
      if (input.valueAsNumber >= Number(input.max)) set(o.min);
      onChange();
      btn.textContent = "Pause";
      timer = window.setInterval(() => {
        set(input.valueAsNumber + (o.step ?? 1));
        onChange();
        if (input.valueAsNumber >= Number(input.max)) stop();
      }, o.play);
    });
    input.addEventListener("pointerdown", stop);
    ctx.onCleanup(stop);
    wrap.classList.add("playable");
    wrap.append(btn);
  }
  return {
    get value() {
      return input.valueAsNumber;
    },
    set value(v) {
      set(v);
    },
    setMax(max) {
      input.max = String(max);
      show();
    },
    show: (on) => void (wrap.hidden = !on),
  };
}

export function select<T extends string>(
  ctx: Ctx, label: string, options: Record<T, string>, value: NoInfer<T>, onChange: () => void,
): { readonly value: T; show(on: boolean): void } {
  const input = document.createElement("select");
  for (const [v, text] of Object.entries(options) as [T, string][]) input.add(new Option(text, v, false, v === value));
  const wrap = field(ctx, label, input);
  input.addEventListener("change", onChange);
  return {
    get value() {
      return input.value as T;
    },
    show: (on) => void (wrap.hidden = !on),
  };
}

export function textInput(ctx: Ctx, label: string, value: string, maxLength: number, onChange: () => void) {
  const input = document.createElement("input");
  input.value = value;
  input.maxLength = maxLength;
  input.spellcheck = false;
  input.autocomplete = "off";
  field(ctx, label, input);
  input.addEventListener("input", onChange);
  return input;
}

export function checkbox(ctx: Ctx, label: string, checked: boolean, onChange: () => void) {
  const input = document.createElement("input");
  input.type = "checkbox";
  input.checked = checked;
  field(ctx, label, input).classList.add("check");
  input.addEventListener("change", onChange);
  return input;
}

/** Draws a chart once it has a width, and again whenever that width changes. */
export function drawToFit(chart: HTMLElement, draw: () => void, signal: AbortSignal): void {
  let last = 0;
  const ro = new ResizeObserver(() => {
    if (chart.clientWidth === last) return;
    last = chart.clientWidth;
    draw();
  });
  ro.observe(chart);
  signal.addEventListener("abort", () => ro.disconnect());
}

/** Colour roles, the same in every picture. */
export type Role = "public" | "secret" | "result" | "";

/** Shows or hides a bare input together with its label. */
export const showField = (input: HTMLElement, on: boolean): void => {
  input.closest<HTMLElement>(".field")!.hidden = !on;
};

/** Large centred lines of working, for steps that are arithmetic rather than a picture. */
export function board(lines: [text: string, role?: Role][], caption = ""): HTMLElement {
  const box = el("div", "board");
  box.append(...lines.map(([t, role]) => rich("p", role ?? "", t)));
  if (caption) box.append(el("small", "", caption));
  return box;
}

/** Three boxes: what each side keeps private, and what everyone can see. */
export function whoKnows(alice: string[], everyone: string[], bob: string[], arriving = false): HTMLElement {
  const box = el("div", "who");
  for (const [name, role, facts] of [["Only Alice", "secret", alice], ["Everyone", "public", everyone], ["Only Bob", "secret", bob]] as const) {
    const col = el("div", role);
    col.append(el("h4", "", name), ...(facts.length ? facts : ["nothing yet"]).map((t) => el("p", arriving && role === "public" ? (t.startsWith("A") ? "from-left" : t.startsWith("B") ? "from-right" : "") : "", t)));
    box.append(col);
  }
  return box;
}

/** Arrowheads: "arrow" stops short of a large dot, "arrow tip" ends exactly on the point. */
const MARKERS = `<defs>${["public", "secret"].flatMap((role) => [["", 16], ["-tip", 10]].map(([kind, ref]) =>
  `<marker id="arrow-${role}${kind}" viewBox="0 0 10 10" refX="${ref}" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10Z" class="head ${role}"/></marker>`)).join("")}</defs>`;

export const svg = (w: number, h: number, label: string, body: string): string =>
  `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${label}">${MARKERS}${body}</svg>`;

export const line = (x1: number, y1: number, x2: number, y2: number, cls: string): string =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${cls}"/>`;
export const dot = (x: number, y: number, r: number, cls: string, tip = ""): string =>
  `<circle cx="${x}" cy="${y}" r="${r}" class="${cls}"${tip && ` data-tip="${tip}"`}/>`;
export const text = (x: number, y: number, s: string | number, cls = "", anchor = "middle"): string =>
  `<text x="${x}" y="${y}" class="${cls}" text-anchor="${anchor}">${s}</text>`;

/** A label kept inside the drawing, above its point unless told otherwise. */
export const tag = (x: number, y: number, s: string, w: number, below = y < 44): string => {
  const half = s.length * 4.6 + 10;
  const cx = Math.min(Math.max(x, half + 2), w - half - 2);
  const cy = below ? y + 28 : y - 26;
  return `<rect x="${cx - half}" y="${cy - 14}" width="${half * 2}" height="28" rx="14" class="tagbox"/>${text(cx, cy + 6, s, "tag")}`;
};

/** One floating tooltip for anything carrying data-tip. */
export function installTooltip(): void {
  const tip = el("div", "tooltip");
  tip.hidden = true;
  document.body.append(tip);
  const show = (e: PointerEvent) => {
    const target = (e.target as Element).closest?.("[data-tip]");
    tip.hidden = !target;
    if (!target) return;
    tip.textContent = target.getAttribute("data-tip");
    // Sit centered above the thing itself, so that its neighbors stay visible. Below it if there is no room.
    const box = target.getBoundingClientRect();
    const middle = box.left + box.width / 2 - tip.offsetWidth / 2;
    const above = box.top - tip.offsetHeight - 8;
    tip.style.left = `${Math.max(8, Math.min(middle, innerWidth - tip.offsetWidth - 8))}px`;
    tip.style.top = `${above < 4 ? box.bottom + 8 : above}px`;
  };
  document.addEventListener("pointermove", show);
  document.addEventListener("pointerdown", show);
  addEventListener("scroll", () => (tip.hidden = true), { passive: true });
}
