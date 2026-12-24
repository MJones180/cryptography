import "@fontsource-variable/quicksand";
import "@fontsource-variable/roboto";
import "./style.css";
import { CAPTIONS } from "./captions";
import { ACRONYMS, acronymsIn } from "./glossary";
import { icon } from "./icons";
import { choose, compare, glossary, others, start } from "./pages";
import { PLAY } from "./play";
import { quantum } from "./quantum";
import { QUIZ, type Quiz } from "./quiz";
import { el, installTooltip, rich, type Ctx, type Step, type Viz } from "./ui";
import { VIZZES } from "./viz";

const nav = document.getElementById("nav")!;
const main = document.getElementById("main")!;
let cleanups: (() => void)[] = [];

const PAGES: Record<string, { name: string; note: string; show: (main: HTMLElement, signal: AbortSignal) => void }> = {
  start: { name: "Start here", note: "How they fit together", show: start },
  choose: { name: "Which one do I need?", note: "Good choices by task", show: choose },
  quantum: { name: "Quantum computers", note: "What they would break", show: quantum },
  others: { name: "Other algorithms", note: "And how often they're used", show: others },
  compare: { name: "Side by side", note: "Sizes and quantum safety", show: compare },
  glossary: { name: "Glossary", note: "Short names and terms", show: glossary },
};

const paragraphs = (cls: string, lines: string[]) => lines.map((t) => rich("p", cls, t));
const button = (cls: string, label: string, onClick: () => void) => {
  const b = el("button", cls, label) as HTMLButtonElement;
  b.addEventListener("click", onClick);
  return b;
};

function question(q: Quiz): HTMLElement {
  const card = el("div", "card quiz");
  const reply = el("p", "verdict");
  reply.setAttribute("role", "status");
  const options = q.options.map((text, i) => button("option", text, () => {
    options.forEach((o) => o.classList.remove("right", "wrong"));
    options[i].classList.add(i === q.answer ? "right" : "wrong");
    reply.textContent = i === q.answer ? `✓ Right. ${q.why}` : "✗ Not quite. Try another answer.";
  }));
  card.append(el("h3", "", q.ask), ...options, reply);
  return card;
}

function show(viz: Viz, first: number): void {
  const facts = el("div", "facts");
  for (const [title, body] of [["How common is it?", viz.facts.used], ["What makes it secure?", viz.facts.lock], ["Quantum computers", viz.facts.quantum]]) {
    const card = el("div", "card");
    card.append(el("h2", "", title), rich("p", "", body));
    if (title === "Quantum computers") {
      const why = el("a", "why-link", "See why") as HTMLAnchorElement;
      why.href = "#quantum";
      card.append(why);
    }
    facts.append(card);
  }

  const panel = el("section", "panel");
  const stage = el("div", "stage");
  const controls = el("div", "controls");
  const now = el("div", "now");
  now.setAttribute("aria-live", "polite");
  const back = button("button quiet", "Back", () => ctx.goTo(step - 1));
  const next = button("button", "Next step", () => ctx.goTo(step === items.length ? 1 : step + 1));
  const dots = el("div", "dots");
  const bar = el("div", "bar");
  bar.append(back, dots, next);
  const picture = el("div", "picture");
  if (!viz.noSecrets) {
    const key = el("p", "swatches");
    key.append(el("span", "public", "Public"), el("span", "secret", "Secret"), el("span", "result", "Result"));
    picture.append(key);
  }
  const seeing = el("p", "seeing");
  picture.append(stage, seeing);
  const side = el("div", "side");
  side.append(now, controls);
  panel.append(bar, picture, side);

  const names = el("section", "card names");
  const list = el("ol", "steps");
  const stop = new AbortController();
  cleanups.push(() => stop.abort());
  const plays = PLAY[viz.id].map((p) => {
    const card = el("section", "card play-card");
    const box = el("div");
    card.append(el("h3", "", p.title), rich("p", "", p.intro), box);
    p.mount(box, stop.signal);
    return card;
  });
  const quiz = el("div", "more");
  quiz.append(...QUIZ[viz.id].map(question));
  const more = el("div", "more");
  more.append(...viz.more.map((n) => {
    const card = el("div", "card");
    card.append(el("h3", "", n.title), rich("p", "", n.text));
    return card;
  }));
  const at = VIZZES.indexOf(viz);
  const onward = el("p", "onward");
  for (const [v, label] of [[VIZZES[at - 1], "Previous"], [VIZZES[at + 1], "Next"]] as const) {
    if (!v) continue;
    const a = el("a", "button", `${label}: ${v.name}`) as HTMLAnchorElement;
    a.href = `#${v.id}`;
    onward.append(a);
  }
  main.replaceChildren(
    el("h1", "", viz.name), el("p", "full", viz.full), rich("p", "lead", viz.quick), facts, panel, names,
    el("h2", "", "The full example, step by step"),
    el("p", "", "The same steps in more detail. The numbers follow the controls above."),
    list, el("h2", "", "Try it yourself"), ...plays,
    el("h2", "", "Check yourself"), quiz,
    el("h2", "", "More to know"), more, onward,
  );

  let step = first;
  let draw: (w: number) => Step[] = () => [];
  const items: { li: HTMLElement; title: HTMLElement; body: HTMLElement; dot: HTMLButtonElement }[] = [];

  const run = () => {
    const steps = draw(stage.clientWidth);
    if (step > steps.length) {
      step = 1;
      return run();
    }
    const s = steps[step - 1];
    seeing.replaceChildren(el("b", "", "What you're seeing: "), CAPTIONS[viz.id][step - 1]);
    now.replaceChildren(el("p", "count", `Step ${step} of ${steps.length}`), el("h2", "", s.title), rich("p", "", s.quick), ...paragraphs("math", s.math));
    back.disabled = step === 1;
    next.textContent = step === steps.length ? "Start over" : "Next step";
    steps.forEach((st, i) => {
      if (!items[i]) {
        const li = el("li", "card");
        const [title, body] = [el("h3"), el("div")];
        li.append(title, body, button("button", "Show in picture", () => {
          ctx.goTo(i + 1);
          panel.scrollIntoView({ block: "start" });
        }));
        list.append(li);
        const dot = button("", String(i + 1), () => ctx.goTo(i + 1));
        dots.append(dot);
        items[i] = { li, title, body, dot };
      }
      const { li, title, body, dot } = items[i];
      li.classList.toggle("current", i + 1 === step);
      dot.classList.toggle("done", i + 1 < step);
      if (i + 1 === step) dot.setAttribute("aria-current", "step");
      else dot.removeAttribute("aria-current");
      dot.dataset.tip = st.title;
      dot.setAttribute("aria-label", `Step ${i + 1}: ${st.title}`);
      title.textContent = st.title;
      body.replaceChildren(rich("p", "", st.quick), ...paragraphs("math", st.math), ...paragraphs("", st.detail));
    });
  };

  const ctx: Ctx = {
    stage, controls,
    get step() {
      return step;
    },
    goTo(n) {
      if (n < 1 || n > items.length) return;
      step = n;
      // Entrance animations play on a step change, not while a slider is moving.
      stage.classList.add("fresh");
      // Keep the step in the address so a reload or shared link returns to it.
      history.replaceState(null, "", `#${viz.id}/${n}`);
      run();
      setTimeout(() => stage.classList.remove("fresh"), 900);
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
  addEventListener("keydown", (e) => {
    if ((e.target as Element).closest("input, select") || e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.key === "ArrowRight") ctx.goTo(step + 1);
    if (e.key === "ArrowLeft") ctx.goTo(step - 1);
  }, { signal: stop.signal });
  viz.mount(ctx);
  run();

  // Built last, from the words actually on the page.
  const found = acronymsIn(`${viz.name} ${main.innerText}`);
  const dl = el("dl");
  for (const name of found) {
    const row = el("div");
    row.append(el("dt", "", name), rich("dd", "", ACRONYMS[name]));
    dl.append(row);
  }
  names.append(el("h2", "", "Short names on this page"), dl);
}

function route(): void {
  cleanups.forEach((fn) => fn());
  cleanups = [];
  const [id, step] = location.hash.slice(1).split("/");
  const viz = VIZZES.find((v) => v.id === id);
  const page = PAGES[id] ?? PAGES.start;
  if (viz) show(viz, Math.max(1, Math.floor(Number(step)) || 1));
  else {
    const stop = new AbortController();
    cleanups.push(() => stop.abort());
    page.show(main, stop.signal);
  }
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
  const a = el("a") as HTMLAnchorElement;
  a.href = `#${id}`;
  const words = el("span", "", name);
  words.append(el("small", "", note));
  a.append(icon(id), words);
  return a;
};
const group = (title: string, cls: string, links: HTMLElement[]) => {
  const box = el("section", cls);
  if (title) box.append(el("h2", "", title));
  box.append(...links);
  nav.append(box);
};
const page = (id: string) => link(id, PAGES[id].name, PAGES[id].note);
group("", "", [page("start")]);
for (const [title, cls] of [["Used everywhere", "everywhere"], ["New and growing", "growing"], ["Less common", "rare"]])
  group(title, cls, VIZZES.filter((v) => v.group === title).map((v) => link(v.id, v.name, v.job)));
group("Reference", "", ["choose", "quantum", "others", "compare", "glossary"].map(page));

installTooltip();
addEventListener("hashchange", route);
route();
