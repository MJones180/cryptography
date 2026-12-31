import "@fontsource-variable/quicksand";
import "@fontsource-variable/roboto";
import "./style.css";
import { CAPTIONS } from "./captions";
import { ACRONYMS, acronymsIn } from "./glossary";
import { level, levelSwitch, setLevel } from "./level";
import { LEVELS, SIMPLE_CAPTIONS, SIMPLE_PLAYS, SIMPLE_TITLES } from "./levels";
import { icon } from "./icons";
import { curves } from "./curves";
import { choose, compare, glossary, others, start } from "./pages";
import { PLAY } from "./play";
import { quantum } from "./quantum";
import { story } from "./story";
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
  curves: { name: "Which curves are safe?", note: "Ed25519, P-256 and P-384", show: curves },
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
    reply.replaceChildren(...rich("span", "", i === q.answer ? `✓ Right. ${q.why}` : "✗ Not quite. Try another answer.").childNodes);
  }));
  options.forEach((o, i) => o.replaceChildren(...rich("span", "", q.options[i]).childNodes));
  card.append(rich("h3", "", q.ask), ...options, reply);
  return card;
}

/** Short lines of math as they are. Long ones wait behind a button. */
const working = (lines: string[]): HTMLElement[] => {
  const long = (t: string) => t.split("\n").length > 2 || lines.length > 3 || t.startsWith("Multiply those whose");
  const out = paragraphs("math adv", lines.filter((t) => !long(t)));
  if (lines.some(long)) {
    const more = el("details", "adv");
    more.append(el("summary", "", "Show the working"), ...paragraphs("math", lines.filter(long)));
    out.push(more);
  }
  return out;
};

/** Text for one level only. */
const plain = (node: HTMLElement) => (node.classList.add("plain"), node);
const adv = (node: HTMLElement) => (node.classList.add("adv"), node);

function show(viz: Viz, first: number): void {
  const words = LEVELS[viz.id];
  const facts = el("div", "facts");
  for (const [title, body] of [["How common is it?", viz.facts.used], ["What makes it secure?", viz.facts.lock], ["Quantum computers", viz.facts.quantum]]) {
    const card = el("div", "card");
    card.append(el("h2", "", title));
    if (body === viz.facts.lock) card.append(plain(rich("p", "", words.lock)), adv(rich("p", "", body)));
    else card.append(rich("p", "", body));
    if (title === "Quantum computers") {
      const why = el("a", "why-link", "See why") as HTMLAnchorElement;
      why.href = "#quantum";
      card.append(why);
    }
    facts.append(card);
  }

  const panel = el("section", "panel walk");
  const stage = el("div", "stage");
  const controls = el("div", "controls");
  const now = el("div", "now told");
  now.setAttribute("aria-live", "polite");
  const back = button("button quiet", "Back", () => ctx.goTo(step - 1));
  const next = button("button", "Next step", () => ctx.goTo(step === items.length ? 1 : step + 1));
  const dots = el("div", "dots");
  const bar = el("div", "bar");
  bar.append(back, dots, next);
  const key = el("p", "swatches");
  const roles = [["public", "Public"], ["secret", "Secret"], ["result", "Result"]].map(([role, name]) => el("span", role, name));
  key.append(...roles);
  const seeing = el("p", "seeing");
  const formally = adv(el("p", "formally"));
  const other = button("swap", "", () => setLevel(level() === "simple" ? "advanced" : "simple", other));
  panel.append(bar, stage, key, seeing, controls, now, formally, other);

  const names = el("section", "card names");
  const list = el("ol", "steps");
  const stop = new AbortController();
  cleanups.push(() => stop.abort());
  const plays = PLAY[viz.id].map((p) => {
    const card = el("section", `panel play-card${p.advanced ? " adv" : ""}`);
    const box = el("div", "try");
    card.append(el("h3", "", p.title), ...(SIMPLE_PLAYS[p.title] ? [plain(rich("p", "", SIMPLE_PLAYS[p.title])), adv(rich("p", "", p.intro))] : [rich("p", "", p.intro)]), box);
    p.mount(box, stop.signal);
    return card;
  });
  const quiz = el("div", "more");
  quiz.append(...QUIZ[viz.id].map((q) => {
    const card = question(q);
    return q.level === "simple" ? plain(card) : q.level === "advanced" ? adv(card) : card;
  }), adv(question(words.quiz)));
  const formal = adv(el("section", "card names"));
  const defs = el("dl", "defs");
  for (const [label, text] of words.formal) {
    const row = el("div");
    row.append(el("dt", "", label), rich("dd", "", text));
    defs.append(row);
  }
  formal.append(defs);
  const like = plain(el("section", "like"));
  like.append(el("h2", "", "Picture it like this"), el("p", "", words.like), story(viz.id));
  const more = el("div", "more");
  more.append(...viz.more.map((n) => {
    const card = el("div", `card${n.advanced ? " adv" : ""}`);
    card.append(el("h3", "", n.title), rich("p", "", n.text));
    if (n.link) {
      const a = el("a", "why-link", n.link[1]) as HTMLAnchorElement;
      a.href = `#${n.link[0]}`;
      card.append(a);
    }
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
    el("h1", "", viz.name), el("p", "full", viz.full), rich("p", "lead", viz.quick), like, facts, panel, names,
    plain(el("h2", "", "The whole story, step by step")), adv(el("h2", "", "The full example, step by step")),
    adv(el("p", "", "The same steps in more detail. The numbers follow the controls above.")),
    list, adv(el("h2", "", "Formal summary")), formal, el("h2", "", "Try it yourself"), ...plays,
    el("h2", "", "Check yourself"), quiz,
    el("h2", "", "More to know"), more, onward,
  );

  let step = first;
  let draw: (w: number) => Step[] = () => [];
  const items: { li: HTMLElement; title: HTMLElement; body: HTMLElement; dot: HTMLButtonElement }[] = [];

  const run = () => {
    // A panel that isn't laid out yet has no width. It's drawn again once it does.
    const steps = draw(stage.clientWidth || 320);
    if (step > steps.length) {
      step = 1;
      return run();
    }
    if (level() === "simple") steps.forEach((s, i) => (s.title = SIMPLE_TITLES[viz.id]?.[i + 1] ?? s.title));
    const s = steps[step - 1];
    seeing.textContent = (level() === "simple" && SIMPLE_CAPTIONS[viz.id]?.[step]) || CAPTIONS[viz.id][step - 1];
    // Explain only the colors that this picture uses.
    roles.forEach((r) => (r.hidden = !stage.querySelector(`.${r.className}:not(.head)`)));
    key.hidden = !!viz.noSecrets || !!viz.ownColors?.[level()]?.includes(step) || roles.filter((r) => !r.hidden).length < 2;
    controls.hidden = !controls.querySelector(".field:not([hidden])");
    formally.replaceChildren(el("b", "", "Formally: "), ...rich("span", "", words.steps[step - 1][2]).childNodes);
    other.textContent = level() === "simple" ? "Show the math for this step" : "Explain this step simply";
    now.replaceChildren(el("p", "count", `Step ${step} of ${steps.length}`), el("h2", "", s.title), plain(rich("p", "", words.steps[step - 1][0])), adv(rich("p", "", s.quick)), ...working(s.math));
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
      const [what, why, formalNote] = words.steps[i];
      const note = adv(el("p", "formally"));
      note.append(el("b", "", "Formally: "), ...rich("span", "", formalNote).childNodes);
      body.replaceChildren(...paragraphs("plain", [what, why]), adv(rich("p", "", st.quick)), ...paragraphs("math adv", st.math), ...paragraphs("adv", st.detail), note);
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
  const dl = el("dl");
  const listNames = () => {
    dl.replaceChildren();
    // Leave out this list itself and the links to other pages.
    names.hidden = onward.hidden = true;
    const found = acronymsIn(`${viz.name} ${main.innerText}`);
    names.hidden = onward.hidden = false;
    for (const name of found) {
      const row = el("div");
      row.append(el("dt", "", name), rich("dd", "", ACRONYMS[name]));
      dl.append(row);
    }
  };
  listNames();
  addEventListener("levelchange", () => {
    run();
    listNames();
  }, { signal: stop.signal });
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
  const pageStop = new AbortController();
  cleanups.push(() => pageStop.abort());
  main.prepend(levelSwitch(pageStop.signal));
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
group("Reference", "", ["choose", "curves", "quantum", "others", "compare", "glossary"].map(page));

// On small screens the menu is one long row. An arrow at each end shows that there is more, and moves along it.
// Screen readers and keyboards skip the arrows, since every link can be reached directly.
const more = (["back", "on"] as const).map((way) => {
  const box = el("div", `nav-more ${way}`);
  const button = el("button") as HTMLButtonElement;
  button.tabIndex = -1;
  button.innerHTML = `<svg viewBox="0 0 24 24"><path d="${way === "on" ? "M9 5l7 7-7 7" : "M15 5l-7 7 7 7"}"/></svg>`;
  button.addEventListener("click", () => nav.scrollBy({
    left: (way === "on" ? 0.7 : -0.7) * nav.clientWidth,
    behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
  }));
  box.setAttribute("aria-hidden", "true");
  box.append(button);
  return box;
});
nav.prepend(more[0]);
nav.append(more[1]);
const showMore = () => {
  const rest = nav.scrollWidth - nav.clientWidth - nav.scrollLeft;
  more[0].classList.toggle("shown", nav.scrollLeft > 8);
  more[1].classList.toggle("shown", rest > 8);
};
nav.addEventListener("scroll", showMore, { passive: true });
new ResizeObserver(showMore).observe(nav);

installTooltip();
addEventListener("hashchange", route);
route();
showMore();
document.fonts.ready.then(showMore);
