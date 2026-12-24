import { el } from "./ui";

/** The reading level. The page carries both versions, and CSS shows the one that matches. */
export type LevelName = "simple" | "advanced";
const KEY = "level";
const root = document.documentElement;

const saved = (): LevelName => {
  try {
    return localStorage.getItem(KEY) === "advanced" ? "advanced" : "simple";
  } catch {
    return "simple"; // Storage can be blocked. The switch still works for this visit.
  }
};
export const level = (): LevelName => root.dataset.level as LevelName;

/** Changes level, keeping whatever was clicked in the same place on screen. */
export function setLevel(next: LevelName, anchor?: HTMLElement): void {
  const before = anchor?.getBoundingClientRect().top;
  root.dataset.level = next;
  try {
    localStorage.setItem(KEY, next);
  } catch { /* see above */ }
  dispatchEvent(new Event("levelchange"));
  if (anchor && before !== undefined) scrollBy({ top: anchor.getBoundingClientRect().top - before, behavior: "instant" });
}
root.dataset.level = saved();

/** The two-way switch at the top of every page. */
export function levelSwitch(signal: AbortSignal): HTMLElement {
  const box = el("div", "level");
  box.setAttribute("role", "group");
  box.setAttribute("aria-label", "Reading level");
  const note = el("p");
  const buttons = (["simple", "advanced"] as const).map((name) => {
    const b = el("button", "", name === "simple" ? "Simple" : "Advanced");
    b.addEventListener("click", () => setLevel(name, box));
    return b;
  });
  const sync = () => {
    buttons.forEach((b, i) => b.setAttribute("aria-pressed", String((i === 0) === (level() === "simple"))));
    note.textContent = level() === "simple" ? "Everyday words, no math needed." : "Full math, formal definitions, attacks and parameters.";
  };
  addEventListener("levelchange", sync, { signal });
  sync();
  box.append(...buttons, note);
  return box;
}
