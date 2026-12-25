import { glyph } from "./story";
import { el, rich, type Role } from "./ui";

/** People joined by lines, with one message on each line. The look of the demo on the start page. */

export interface End { art: string; name: string; /** Lines under the name. "adv" ones need the advanced level. */ says: (string | { adv: string })[]; badge?: { art: string; bad?: boolean } }
export interface Wire { text: string; art?: string; role: Role; dir?: "right" | "left" }

export function scene(ends: End[], wires: Wire[], spy?: { label: string; sees: string }): HTMLElement {
  const box = el("div", `scene stack${ends.length > 2 ? " three" : ""}`);
  ends.forEach((end, i) => {
    const side = el("div", "end");
    const disc = el("div", "disc");
    disc.append(glyph(end.art));
    if (end.badge) {
      const badge = el("span", `badge on${end.badge.bad ? " bad" : ""}`);
      badge.append(glyph(end.badge.art));
      disc.append(badge);
    }
    side.append(disc, el("h4", "", end.name), ...end.says.map((t) => (typeof t === "string" ? el("p", "", t) : rich("p", "adv", t.adv))));
    box.append(side);
    const wire = wires[i];
    if (!wire) return;
    const line = el("div", `wire ${wire.role} to-${wire.dir ?? "right"}`);
    const message = el("span", "message", wire.text);
    if (wire.art) message.prepend(glyph(wire.art));
    line.append(message);
    box.append(line);
  });
  if (spy) {
    const pill = el("div", "spy");
    const label = el("p", "", `${spy.label} `);
    label.append(el("b", "", spy.sees));
    pill.append(glyph("spy"), label);
    box.append(pill);
  }
  return box;
}

/** Names, amounts and bars. `share` runs from 0 to 1. */
export function bars(rows: { name: string; amount: string; share: number }[]): HTMLElement {
  const box = el("div", "bars");
  for (const { name, amount, share } of rows) {
    const row = el("div");
    const bar = el("i");
    bar.style.width = `${share * 100}%`;
    row.append(el("b", "", name), rich("span", "", amount), bar);
    box.append(row);
  }
  return box;
}
