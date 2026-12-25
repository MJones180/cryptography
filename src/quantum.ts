import { gcd, modPow } from "./crypto/math";
import { factorsFromPeriod, period } from "./crypto/shor";
import { level } from "./level";
import { dot, el, line, plainSlider, rich, svg, table, text } from "./ui";

const NUMBERS = [15, 21, 33, 35, 55, 77];
const STEPS = 63;

const FORMAL: [string, string][] = [
  ["Order finding", "Given a coprime to n, find the smallest r with a^r ≡ 1 mod n. Prepare Σ|x⟩|a^x mod n⟩, apply the quantum Fourier transform to the first register, measure, and recover r with continued fractions."],
  ["From order to factors", "If r is even and a^(r/2) is not −1 mod n, then gcd(a^(r/2) ± 1, n) are proper factors. For odd n with at least two distinct prime factors, a random a works with probability at least 1/2."],
  ["Discrete logarithms", "The same method solves the hidden subgroup problem in any finite abelian group. That covers Diffie–Hellman mod p and elliptic curves."],
  ["Estimated cost", "Gidney (2025) estimated that RSA-2048 needs under a million noisy qubits running for under a week, down from 20 million in 2019. Several 2026 preprints go below 100,000, but they assume better hardware or error correction than anyone has shown at that scale. Elliptic curve keys are shorter and need fewer logical qubits than RSA of the same classical strength."],
  ["Grover's algorithm", "Unstructured search over N items takes about (π/4)√N queries, and this is optimal. It parallelizes badly: M machines give only a √M speedup."],
  ["Why lattices resist", "They lead to hidden subgroup problems in non-abelian (dihedral) groups, where no efficient quantum algorithm is known. Quantum sieving improves the attack exponent only slightly."],
];

/** Shor's algorithm: find the repeat, then do ordinary arithmetic. Returns the panel and its draw function. */
function shor(): [HTMLElement, () => void] {
  const panel = el("section", "panel shake");
  const chart = el("div");
  const side = el("div");
  const controls = el("div", "controls");
  const bases = () => Array.from({ length: n() }, (_, a) => a).filter((a) => a > 1 && a < n() - 1 && gcd(a, n()) === 1).slice(0, 14);
  const n = () => NUMBERS[nPick.valueAsNumber];
  const nPick = plainSlider(controls, "Number to factor (n)", 0, NUMBERS.length - 1, 5, () => {
    aPick.max = String(bases().length - 1);
    aPick.value = "0";
    aPick.dispatchEvent(new Event("input"));
  }, (v) => String(NUMBERS[v]));
  const aPick = plainSlider(controls, "Starting number (a)", 0, bases().length - 1, 0, () => draw(), (v) => String(bases()[v]));

  const draw = () => {
    const a = bases()[aPick.valueAsNumber];
    const r = period(a, n());
    const w = chart.clientWidth;
    const [left, right, top, bottom] = [36, w - 10, 56, 290];
    const X = (x: number) => left + (x / STEPS) * (right - left);
    const Y = (v: number) => bottom - (v / n()) * (bottom - top);
    const values = Array.from({ length: STEPS + 1 }, (_, x) => modPow(a, x, n()));
    let s = `<rect x="${X(0)}" y="${top - 8}" width="${X(r) - X(0)}" height="${bottom - top + 16}" rx="8" class="cycle"/>`;
    s += line(left, bottom, right, bottom, "axis") + text(left - 8, bottom + 5, 0, "muted", "end") + text(left - 8, top + 5, n(), "muted", "end");
    s += `<path class="faint" d="M${values.map((v, x) => `${X(x)} ${Y(v)}`).join("L")}"/>`;
    values.forEach((v, x) => (s += dot(X(x), Y(v), v === 1 ? 6 : 3.5, v === 1 ? "fill result" : "node", `${a} to the power ${x} leaves ${v}`)));
    // Shade every other repeat, so that the copies are easy to compare.
    for (let x = 2 * r; x < STEPS; x += 2 * r) s += `<rect x="${X(x)}" y="${top - 8}" width="${X(Math.min(x + r, STEPS)) - X(x)}" height="${bottom - top + 16}" rx="8" class="cycle"/>`;
    s += line(X(0), 34, X(r), 34, "span") + text(Math.max(X(r / 2), 104), 22, `repeats every ${r} steps`, "tag");
    s += text((left + right) / 2, bottom + 34, level() === "simple" ? "times multiplied" : "power x", "muted");
    chart.innerHTML = svg(w, bottom + 44, `Remainders of ${a} to the power x, divided by ${n()}. They repeat every ${r} steps.`, s);

    const found = factorsFromPeriod(a, n(), r);
    const lines = [`1. The pattern's length: r = ${r}`];
    if (found === "odd") lines.push(`2. ${r} is odd, so it can't be halved. Unlucky: try another a.`);
    else if (found === "minus one") lines.push(`2. ${a} to the power ${r / 2} leaves ${n() - 1}, which is n − 1. Unlucky: try another a.`);
    else {
      const [f, g] = found.factors;
      lines.push(
        `2. Halfway through, ${a} to the power ${r / 2} leaves ${found.half}`,
        `3. Largest number dividing both ${found.half - 1} and ${n()}: ${f}`,
        `4. Largest number dividing both ${found.half + 1} and ${n()}: ${g}`,
        `✓ ${n()} = ${f} × ${g}`,
      );
    }
    const lucky = typeof found === "object";
    const answer = lucky ? lines.pop()! : "✗ Unlucky start. Pick another starting number.";
    const verdict = el("p", "verdict", answer);
    verdict.setAttribute("role", "status");
    side.replaceChildren(...lines.map((t) => rich("p", "math adv", t)), verdict);
  };
  const seeing = el("p", "seeing", "The dots start over at every green one. The first shaded part is one full pattern.");
  panel.append(
    el("h2", "", "How it breaks RSA"),
    rich("p", "plain", "Keep multiplying by the starting number, and each time keep only what's left over after dividing by the number to split. The leftovers look random, but they always repeat. How long the pattern is gives away the two secret primes."),
    rich("p", "adv", "Raise a to higher and higher powers, keeping only the remainder after dividing by n. The results look random but always repeat, and the length of the pattern gives away the factors of n."),
    controls, chart, seeing, side,
  );
  return [panel, draw];
}

/** Whether data stays safe: time needed against time available. */
function timeline(): HTMLElement {
  const card = el("section", "panel play-card");
  const controls = el("div", "controls three");
  const years = (v: number) => (v === 1 ? "1 year" : `${v} years`);
  const secret = plainSlider(controls, "Keep data secret for", 0, 30, 10, () => draw(), years);
  const move = plainSlider(controls, "Switching takes", 0, 15, 5, () => draw(), years);
  const arrive = plainSlider(controls, "Machine arrives in", 1, 40, 12, () => draw(), years);
  const bars = el("div", "years");
  const verdict = el("p", "verdict");
  verdict.setAttribute("role", "status");
  const draw = () => {
    const [x, y, z] = [secret.valueAsNumber, move.valueAsNumber, arrive.valueAsNumber];
    const row = (label: string, parts: [string, number, string][]) => {
      const track = el("div");
      for (const [cls, n, name] of parts) {
        if (!n) continue;
        const bar = el("i", cls);
        bar.style.width = `${(n / 45) * 100}%`;
        bar.dataset.tip = `${name}: ${years(n)}`;
        track.append(bar);
      }
      track.append(el("span", "", years(parts.reduce((n, p) => n + p[1], 0))));
      return [el("b", "", label), track];
    };
    bars.replaceChildren(
      ...row("Time you need", [["public", y, "Switching"], ["secret", x, "Staying secret"]]),
      ...row("Time you have", [["result", z, "Until a big enough quantum computer"]]),
    );
    verdict.textContent = x + y > z
      ? `✗ Too late by ${years(x + y - z)}. Data you send just before switching could be read while it still matters.`
      : `✓ Safe${x + y === z ? ", but only just" : `, with ${years(z - x - y)} to spare`}, if your guess is right.`;
  };
  const key = el("p", "swatches");
  key.append(el("span", "public", "Switching"), el("span", "secret", "Staying secret"), el("span", "result", "Until a quantum computer"));
  card.append(
    el("h3", "", "Do you need to act now?"),
    rich("p", "", "Someone can record encrypted traffic today and decrypt it years later. So what matters is how long your data has to stay secret, not just when the machine arrives."),
    controls, key, bars, verdict,
    rich("p", "", "Nobody knows when, or if, a big enough machine will exist. Set your own guess and see what follows from it."),
  );
  draw();
  return card;
}

export function quantum(main: HTMLElement, signal: AbortSignal): void {
  const [panel, draw] = shor();
  const search = el("section", "panel play-card");
  const bars = el("div", "bars");
  for (const [name, now, later] of [["AES-128", 128, 64], ["AES-256", 256, 128], ["Finding an input for a SHA-256 hash", 256, 128]] as const) {
    const row = el("div");
    const [a, b] = [el("i"), el("i", "later-bar")];
    a.style.width = `${(now / 256) * 100}%`;
    b.style.width = `${(later / 256) * 100}%`;
    row.append(el("b", "", name), rich("span", "", `2^${now} tries → 2^${later}`), a, b);
    bars.append(row);
  }
  const key = el("p", "swatches");
  key.append(el("span", "public", "Ordinary computer"), el("span", "result", "Quantum computer"));
  search.append(
    rich("p", "plain", "AES and SHA-256 have no hidden pattern to find, so a quantum computer can only guess faster. Careful with these bars: 2^128 means 2 multiplied by itself 128 times, so even a slightly longer bar means vastly more work."),
    rich("p", "adv", "AES and SHA-256 have no hidden pattern to find. The best known quantum attack, Grover's algorithm, only makes guessing faster: it halves the exponent. The bars show the exponent, so a slightly longer bar already means far more work."),
    key, bars,
    rich("p", "", "2^128 tries is still far out of reach, so AES-256 and SHA-256 are fine. AES-128 looks weaker on paper, but those 2^64 steps have to run one after another on a quantum computer, which makes the attack impractical in reality."),
  );
  const fate = el("section", "card");
  fate.append(table("", [
    ["RSA", "Broken", "The pattern above reveals the two primes.", "ML-KEM, ML-DSA"],
    ["Diffie–Hellman", "Broken", "A similar pattern reveals the secret exponent.", "ML-KEM"],
    ["Elliptic curves", "Broken", "A similar pattern reveals the number of hops.", "ML-KEM, ML-DSA"],
    ["AES", "Holds up", "Only faster guessing.", "AES-256 for extra margin"],
    ["SHA-256", "Holds up", "Only faster guessing.", "No change needed"],
    ["Lattices", "Believed safe", "No useful pattern has been found.", "Already the replacement"],
    ["Hash-based signatures", "Believed safe", "As strong as the hash itself.", "Already a replacement"],
    ["Error-correcting codes", "Believed safe", "No useful pattern has been found.", "Already a replacement"],
  ], ["Algorithm", "Against a large quantum computer", "Why", "What to use"]));
  const like = el("section", "like plain");
  like.append(el("h2", "", "Picture it like this"), el("p", "", "Imagine a song that repeats, but the loop is so long that you'd never hear it come round. An ordinary computer has to listen note by note. A quantum computer can sense the rhythm of the whole song at once, and knowing how long the loop is happens to be enough to break the lock."));
  const formal = el("section", "card names adv");
  const defs = el("dl", "defs");
  for (const [label, body] of FORMAL) {
    const row = el("div");
    row.append(el("dt", "", label), rich("dd", "", body));
    defs.append(row);
  }
  formal.append(el("h2", "", "Formal summary"), defs);
  main.replaceChildren(
    el("h1", "", "What quantum computers change"),
    rich("p", "lead", "A big enough quantum computer would break RSA, Diffie–Hellman and elliptic curves. Today's machines are far too small. It wouldn't break everything, and replacements are already in use."),
    like, panel,
    rich("p", "", "An ordinary computer can find the pattern here because the number is tiny. For a 617-digit number the pattern is far too long to ever see. A quantum computer can find its length without listing the values, using Shor's algorithm. Everything after that is quick, ordinary arithmetic."),
    el("h2", "", "Why AES and SHA-256 survive"), search,
    el("h2", "", "What happens to each one"), fate,
    el("h2", "", "Timing"), timeline(), formal,
  );
  draw();
  addEventListener("resize", draw, { signal });
  addEventListener("levelchange", draw, { signal });
}
