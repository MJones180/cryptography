import { el, plainSlider, rich, table } from "./ui";

/** NIST's dates for making new signatures and keys, as published on December 30, 2026. Each part is [status, years]. */
const FIRST_YEAR = 2027;
const DATES: [name: string, parts: [status: Status, years: number][]][] = [
  ["Ed25519 and P-256", [["risky", 1], ["stop", 6]]],
  ["P-384, P-521 and RSA (2,048 bits or more)", [["fine", 2], ["risky", 4], ["stop", 1]]],
  ["ML-KEM, ML-DSA and SLH-DSA", [["fine", 7]]],
];
type Status = "fine" | "risky" | "stop";
const STATUS: Record<Status, [label: string, official: string]> = {
  fine: ["Allowed", "acceptable"],
  risky: ["Being phased out", "deprecated"],
  stop: ["Not allowed", "disallowed"],
};

const CURVES: string[][] = [
  ["Ed25519, X25519", "128-bit", "Move off soon", "A well-made curve that is hard to misuse. The concern is its size, not a known flaw in its design. NIST names Ed25519. X25519 uses the same underlying curve, but isn't listed by name."],
  ["P-256", "128-bit", "Move off soon", "A different design at the same size, and it got the same warning."],
  ["secp256k1 (Bitcoin)", "128-bit", "Move off soon", "Not named, but it fits the description: a prime-field curve that isn't P-384 or P-521."],
  ["P-384", "192-bit", "OK as a stopgap", "Far more margin. NIST allows it through 2028, then phases it out."],
  ["P-521", "About 256-bit", "OK as a stopgap", "The largest NIST curve. It has the same dates as P-384, but less software supports it."],
  ["Pairing curves (BLS)", "Varies", "Replace now", "Their extra structure gives attackers a second way in. The agencies list them among the most vulnerable."],
];

const FORMAL: [string, string][] = [
  ["Generic attack", "Pollard rho takes about 0.886√n group operations, so security is half the bit length of the group order: about 2^126 for Ed25519, 2^128 for P-256 and 2^192 for P-384. This is the best published attack on all three."],
  ["Special structure", "Pairings map the curve problem into a finite field of p^k elements, where the embedding degree k is small. There, number field sieve variants run in sub-exponential time. Ed25519 and the NIST prime curves have an enormous k, so this doesn't apply to them."],
  ["Other weak curves", "Anomalous curves (#E = p) fall to a linear-time attack. A group order with only small factors falls to Pohlig–Hellman. Standard curves are chosen to avoid both."],
  ["Binary curves", "NIST also deprecates the large binary curves, such as K-409 and B-571. So a large size alone doesn't earn a curve the later dates."],
  ["Ed448", "NIST gives Ed448 the same dates as P-384. The joint statement exempts only P-384 and P-521 among prime-field curves, so read literally it covers Ed448 too."],
  ["Quantum attack", "Shor's algorithm runs in polynomial time. Going from 256 to 384 bits raises the qubit and gate counts by a modest factor, not an exponential one."],
  ["Hybrids", "NIST's table still allows a disallowed scheme as one part of a dual signature, or as one input to a hybrid key exchange, provided another part is approved."],
];

function datesChart(): HTMLElement {
  const card = el("section", "panel play-card");
  const chart = el("div", "dates");
  for (const [name, parts] of DATES) {
    const track = el("div");
    let year = FIRST_YEAR;
    for (const [status, years] of parts) {
      const last = year + years - 1;
      const when = last === FIRST_YEAR + 6 ? `${year} on` : years === 1 ? String(year) : `${year}–${last}`;
      const part = el("span", status);
      part.style.flexGrow = String(years);
      part.append(el("b", "", STATUS[status][0]), el("small", "", when));
      part.dataset.tip = `${name}: ${STATUS[status][1]}, ${when}`;
      track.append(part);
      year += years;
    }
    chart.append(rich("h3", "", name), track);
  }
  card.append(
    el("h2", "", "When each one runs out"),
    rich("p", "", "These are NIST's dates for making new signatures and keys. Checking old signatures stays allowed for longer."),
    chart,
    rich("p", "", "The last row has no end date. The 2033 cutoff is still described as a plan, and NIST says it will revise dates as research moves on."),
  );
  return card;
}

/** What a hypothetical shortcut would leave of each curve. */
function marginChart(): HTMLElement {
  const card = el("section", "panel play-card");
  const controls = el("div", "controls");
  const bars = el("div", "bars");
  const verdict = el("p", "verdict");
  verdict.setAttribute("role", "status");
  const FLOOR = 112;
  const cut = plainSlider(controls, "Strength lost to a shortcut", 0, 50, 0, () => draw(), (v) => `${v}%`);
  const draw = () => {
    const left = (bits: number) => Math.round(bits * (1 - cut.valueAsNumber / 100));
    const [small, large] = [left(128), left(192)];
    bars.replaceChildren(...([["Ed25519 and P-256", small], ["P-384", large]] as const).map(([name, bits]) => {
      const row = el("div");
      const bar = el("i", bits < FLOOR ? "weak" : "");
      bar.style.width = `${(bits / 192) * 100}%`;
      row.append(rich("b", "", name), rich("span", "", `2^${bits} steps`), bar);
      return row;
    }));
    verdict.textContent = small >= FLOOR ? "✓ Both are still above the minimum NIST has long used, 112 bits."
      : large >= FLOOR ? "✗ The smaller curves fall below NIST's 112-bit minimum. P-384 is still above it."
      : "✗ Both are below NIST's 112-bit minimum. A bigger curve only helps up to a point.";
  };
  card.append(
    el("h2", "", "Why a bigger curve buys time"),
    rich("p", "", "Suppose someone found a shortcut that removes part of a curve's strength. Move the slider to see what's left. This is a what-if: nobody has published such a shortcut."),
    controls, bars, verdict,
  );
  draw();
  return card;
}

const section = (title: string, ...lines: string[]) => {
  const card = el("section", "card");
  card.append(el("h2", "", title), ...lines.map((t) => rich("p", "", t)));
  return card;
};

export function curves(main: HTMLElement): void {
  const like = el("section", "like plain");
  like.append(el("h2", "", "Picture it like this"), el("p", "", "Think of two safes. Nobody has shown that they can open either one, but experts now say they've heard something worrying about safes of this kind. One has a door 20 centimeters thick and the other has 30. You'd move your valuables to the thicker one today, and order a completely different kind of safe for later."));

  const why = el("div", "more trio");
  why.append(
    section("1. Size", "A bigger curve has more landing points, so counting the jumps takes longer. The best published attack needs about 2^128 steps for Ed25519 and P-256, and about 2^192 for P-384. That is 2^64 times more: about 18 billion billion."),
    section("2. Hidden structure", "A curve with extra mathematical structure can give attackers another way in. Pairing curves have a built-in link to an easier problem. That link makes them useful, and also weaker."),
    section("3. How easy it is to get wrong", "Good math can still be used badly. ECDSA gives away the private key if a one-time number is ever repeated, even on P-384. Ed25519 avoids this by design, so on this point it is the safer one."),
  );

  const verdict = el("section", "card");
  verdict.append(table("", CURVES, ["Curve", "Strength on paper", "What to do", "Why"]));

  const todo = el("div", "more trio");
  todo.append(
    section("Starting something new", "Use ML-DSA to sign and ML-KEM to agree on keys. If your tools don't support them yet, P-384 is the curve to use for now."),
    section("Already using Ed25519", "Don't panic, but plan the switch. Start with keys that protect other keys, sign software or face the internet, and with data that must stay secret for years."),
    section("Using X25519 with ML-KEM", "Keep it. In a hybrid, an attacker has to break both parts, so ML-KEM still protects you if the curve fails."),
  );

  const formal = el("section", "card names adv");
  const defs = el("dl", "defs");
  for (const [label, body] of FORMAL) {
    const row = el("div");
    row.append(el("dt", "", label), rich("dd", "", body));
    defs.append(row);
  }
  formal.append(el("h2", "", "Formal summary"), defs);

  const sources = el("section", "card");
  const list = el("ul");
  for (const [name, href] of [
    ["Joint statement from NSA, NIST, CISA and others, December 30, 2026", "https://www.nist.gov/news-events/news/2026/12/usg-follow-joint-statement-post-quantum-cryptography"],
    ["NIST algorithm transition timelines", "https://csrc.nist.gov/projects/crypto-transitions/timelines"],
  ]) {
    const a = el("a", "", name) as HTMLAnchorElement;
    a.href = href;
    const li = el("li");
    li.append(a);
    list.append(li);
  }
  sources.append(el("h2", "", "Sources"), list, el("p", "", "Checked on December 31, 2026. This is moving quickly, so look there for the latest."));

  main.replaceChildren(
    el("h1", "", "Which curves are safe?"),
    rich("p", "lead", "On December 30, 2026, the NSA, NIST and other US agencies said to move off smaller elliptic curves, including Ed25519 and P-256. P-384 can still be used for now, but only as a stopgap. Nobody has publicly shown a break of any of them."),
    like,
    el("h2", "", "What was announced"),
    rich("p", "", "The agencies say US AI labs made mathematical discoveries that put some public-key cryptography at risk. They haven't said what was found or how practical an attack would be."),
    rich("p", "", "The most urgent items are DSA, some old Diffie–Hellman groups and pairing curves, which should be dealt with immediately. Ordinary curves other than P-384 and P-521 come next. AES and SHA-256 aren't on the list."),
    datesChart(),
    el("h2", "", "Why some curves are safer than others"), why, marginChart(),
    el("h2", "", "Why P-384 but not Ed25519?"),
    rich("p", "", "The agencies haven't given a reason. Size is the likeliest one: Ed25519 and P-256 are built differently, yet they got the same warning. What they share is being smaller."),
    rich("p", "", "So P-384 isn't a better design. It has more room to spare if an attack turns out to be stronger than expected. It also doesn't fix the long-term problem, because a large quantum computer would break every curve here."),
    el("h2", "", "Curve by curve"), verdict,
    el("h2", "", "What to do"), todo, formal, sources,
  );
}
