import "@fontsource-variable/quicksand";
import "@fontsource-variable/roboto";
import "./style.css";
import { compare, others, start } from "./pages";
import { el, installTooltip, type Ctx, type Step, type Viz } from "./ui";
import { VIZZES } from "./viz";

const nav = document.getElementById("nav")!;
const main = document.getElementById("main")!;
let cleanups: (() => void)[] = [];

const PAGES: Record<string, { name: string; note: string; show: (main: HTMLElement) => void }> = {
  start: { name: "Start here", note: "How they fit together", show: start },
  others: { name: "Other algorithms", note: "And how often they're used", show: others },
  compare: { name: "Side by side", note: "Sizes and quantum safety", show: compare },
};

const paragraphs = (cls: string, lines: string[]) => lines.map((t) => el("p", cls, t));

function show(viz: Viz): void {
  const facts = el("div", "facts");
  for (const [title, body] of [["How common is it?", viz.facts.used], ["What makes it secure?", viz.facts.lock], ["Quantum computers", viz.facts.quantum]]) {
    const card = el("div", "card");
    card.append(el("h2", "", title), el("p", "", body));
    facts.append(card);
  }

  const panel = el("section", "panel");
  const key = el("p", "swatches");
  key.append(el("span", "public", "Public"), el("span", "secret", "Secret"), el("span", "result", "Result"));
  const stage = el("div", "stage");
  const side = el("div", "side");
  const now = el("div", "now");
  now.setAttribute("aria-live", "polite");
  const back = el("button", "button quiet", "Back") as HTMLButtonElement;
  const next = el("button", "button", "Next step") as HTMLButtonElement;
  const actions = el("div", "actions");
  actions.append(back, next);
  const controls = el("div", "controls");
  side.append(now, actions, controls);
  const picture = el("div", "picture");
  if (!viz.noSecrets) picture.append(key);
  picture.append(stage);
  panel.append(picture, side);

  const list = el("ol", "steps");
  const more = el("div", "more");
  more.append(...viz.more.map((n) => {
    const card = el("div", "card");
    card.append(el("h3", "", n.title), el("p", "", n.text));
    return card;
  }));
  main.replaceChildren(
    el("h1", "", viz.name), el("p", "lead", viz.quick), facts, panel,
    el("h2", "", "The full example, step by step"),
    el("p", "", "The same steps in more detail. The numbers follow the controls above."),
    list, el("h2", "", "More to know"), more,
  );

  let step = 1;
  let draw: (w: number) => Step[] = () => [];
  const items: { li: HTMLElement; title: HTMLElement; body: HTMLElement }[] = [];

  const run = () => {
    const steps = draw(stage.clientWidth);
    const s = steps[step - 1];
    now.replaceChildren(el("p", "count", `Step ${step} of ${steps.length}`), el("h2", "", s.title), el("p", "", s.quick), ...paragraphs("math", s.math));
    back.disabled = step === 1;
    next.textContent = step === steps.length ? "Start over" : "Next step";
    steps.forEach((st, i) => {
      if (!items[i]) {
        const li = el("li", "card");
        const [title, body] = [el("h3"), el("div")];
        const jump = el("button", "button", "Show in picture");
        jump.addEventListener("click", () => {
          ctx.goTo(i + 1);
          panel.scrollIntoView({ block: "start" });
        });
        li.append(title, body, jump);
        list.append(li);
        items[i] = { li, title, body };
      }
      const { li, title, body } = items[i];
      li.classList.toggle("current", i + 1 === step);
      title.textContent = st.title;
      body.replaceChildren(el("p", "", st.quick), ...paragraphs("math", st.math), ...paragraphs("", st.detail));
    });
  };

  const ctx: Ctx = {
    stage, controls,
    get step() {
      return step;
    },
    goTo(n) {
      step = n;
      run();
    },
    onCleanup: (fn) => cleanups.push(fn),
    onDraw(fn) {
      draw = fn;
      let last = 0;
      const ro = new ResizeObserver(() => {
        if (stage.clientWidth === last) return;
        last = stage.clientWidth;
        run();
      });
      ro.observe(stage);
      cleanups.push(() => ro.disconnect());
      return run;
    },
  };
  back.addEventListener("click", () => ctx.goTo(step - 1));
  next.addEventListener("click", () => ctx.goTo(step === items.length ? 1 : step + 1));
  viz.mount(ctx);
}

function route(): void {
  cleanups.forEach((fn) => fn());
  cleanups = [];
  const id = location.hash.slice(1);
  const viz = VIZZES.find((v) => v.id === id);
  const page = PAGES[id] ?? PAGES.start;
  if (viz) show(viz);
  else page.show(main);
  const current = viz?.id ?? (PAGES[id] ? id : "start");
  document.title = `${viz?.name ?? page.name} · Cryptography visualizer`;
  nav.querySelectorAll("a").forEach((a) => {
    if (a.hash === `#${current}`) {
      a.setAttribute("aria-current", "page");
      a.scrollIntoView({ block: "nearest", inline: "center" });
    } else a.removeAttribute("aria-current");
  });
  scrollTo(0, 0);
}

const link = (id: string, name: string, note: string) => {
  const a = el("a", "", name) as HTMLAnchorElement;
  a.href = `#${id}`;
  a.append(el("small", "", note));
  return a;
};
const page = (id: string) => link(id, PAGES[id].name, PAGES[id].note);
nav.append(page("start"));
for (const group of new Set(VIZZES.map((v) => v.group)))
  nav.append(el("h2", "", group), ...VIZZES.filter((v) => v.group === group).map((v) => link(v.id, v.name, v.job)));
nav.append(el("h2", "", "Reference"), page("others"), page("compare"));

installTooltip();
addEventListener("hashchange", route);
route();
