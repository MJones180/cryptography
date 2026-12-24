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
  group: "Used everywhere" | "New and growing" | "Less common";
  /** What it's for, shown under the name in the menu. */
  job: string;
  /** Hides the public / secret / result key when the picture has no secrets. */
  noSecrets?: boolean;
  /** The quick explanation. */
  quick: string;
  facts: { used: string; lock: string; quantum: string };
  more: { title: string; text: string }[];
  mount(ctx: Ctx): void;
}

export const el = (tag: string, cls = "", text = ""): HTMLElement => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  node.textContent = text;
  return node;
};

let uid = 0;
function field(ctx: Ctx, label: string, input: HTMLElement): HTMLElement {
  const wrap = el("div", "field");
  const lab = el("label", "", label) as HTMLLabelElement;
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

/** Colour roles, the same in every picture. */
export type Role = "public" | "secret" | "result" | "";

/** Shows or hides a bare input together with its label. */
export const showField = (input: HTMLElement, on: boolean): void => {
  input.closest<HTMLElement>(".field")!.hidden = !on;
};

/** Large centred lines of working, for steps that are arithmetic rather than a picture. */
export function board(lines: [text: string, role?: Role][], caption = ""): HTMLElement {
  const box = el("div", "board");
  box.append(...lines.map(([t, role]) => el("p", role ?? "", t)));
  if (caption) box.append(el("small", "", caption));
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
export const tag = (x: number, y: number, s: string, w: number, below = y < 28): string => {
  const half = s.length * 4.2 + 4;
  return text(Math.min(Math.max(x, half), w - half), below ? y + 24 : y - 13, s, "tag");
};

/** One floating tooltip for anything carrying data-tip. */
export function installTooltip(): void {
  const tip = el("div", "tooltip");
  tip.hidden = true;
  document.body.append(tip);
  document.addEventListener("pointermove", (e) => {
    const target = (e.target as Element).closest?.("[data-tip]");
    tip.hidden = !target;
    if (!target) return;
    tip.textContent = target.getAttribute("data-tip");
    tip.style.left = `${Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8)}px`;
    tip.style.top = `${Math.max(e.clientY - tip.offsetHeight - 10, 4)}px`;
  });
}
