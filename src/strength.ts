import { dot, drawToFit, el, line, plainSlider, rich, svg, text } from "./ui";

/** Key sizes in bits at 128, 192 and 256-bit strength. RSA and curves: NIST SP 800-57. ML-KEM: FIPS 203 public keys. */
const LEVELS = [128, 192, 256];
const SERIES = [
  { name: "AES", cls: "s-aes", sizes: [128, 192, 256], quantum: "half", side: "start" },
  { name: "Elliptic curves", cls: "s-ecc", sizes: [256, 384, 512], quantum: "broken", side: "start" },
  { name: "ML-KEM", cls: "s-kem", sizes: [6400, 9472, 12544], quantum: "same", side: "end" },
  { name: "RSA", cls: "s-rsa", sizes: [3072, 7680, 15360], quantum: "broken", side: "start" },
] as const;
const num = (n: number) => n.toLocaleString("en-US");

/** Strength against key size, before and after a large quantum computer. */
export function strengthChart(signal: AbortSignal): HTMLElement {
  const card = el("section", "panel play-card strength");
  const controls = el("div", "controls");
  const pick = plainSlider(controls, "Strength you want", 0, 2, 0, () => draw(), (v) => `${LEVELS[v]}-bit`);
  const wrap = el("div", "field check");
  const quantum = document.createElement("input");
  const label = el("label", "", "Add a large quantum computer") as HTMLLabelElement;
  quantum.type = "checkbox";
  quantum.id = label.htmlFor = "strength-quantum";
  quantum.addEventListener("change", () => draw());
  wrap.append(quantum, label);
  controls.append(wrap);
  const chart = el("div");
  const note = el("p", "verdict");
  note.setAttribute("role", "status");

  const draw = () => {
    const w = chart.clientWidth;
    if (!w) return;
    const small = w < 520;
    const [left, right, top, bottom] = [44, w - 16, 24, 330];
    const [lo, hi] = [Math.log2(96), Math.log2(24576)];
    const X = (bits: number) => left + ((Math.log2(bits) - lo) / (hi - lo)) * (right - left);
    const Y = (s: number) => bottom - (s / 280) * (bottom - top);
    const after = (s: number, q: string) => (!quantum.checked || q === "same" ? s : q === "half" ? s / 2 : 0);
    const want = LEVELS[pick.valueAsNumber];
    let s = "";
    for (const v of [0, 64, 128, 192, 256]) s += line(left, Y(v), right, Y(v), v ? "grid" : "axis") + text(left - 10, Y(v) + 5, v, "muted", "end");
    for (const b of small ? [128, 1024, 8192] : [128, 256, 512, 1024, 2048, 4096, 8192, 16384]) s += text(X(b), bottom + 26, num(b), "muted");
    s += text((left + right) / 2, bottom + 54, small ? "key size in bits, ×8 each step" : "key size in bits, doubling at each step", "muted");
    s += line(left, Y(want), right, Y(want), "want");
    for (const { name, cls, sizes, quantum: q } of SERIES) {
      const pts = sizes.map((b, i): [number, number] => [X(b), Y(after(LEVELS[i], q))]);
      s += `<path class="trend ${cls}" d="M${pts.map((p) => p.join(" ")).join("L")}"/>`;
      pts.forEach(([x, y], i) => (s += dot(x, y, i === pick.valueAsNumber ? 9 : 6, `mark ${cls}`, `${name} with ${num(sizes[i])}-bit keys: ${after(LEVELS[i], q) || "no"} ${after(LEVELS[i], q) ? "-bit strength" : "real protection"}`.replace(" -bit", "-bit"))));
    }
    chart.innerHTML = svg(w, bottom + 64, "Strength in bits against key size for AES, elliptic curves, ML-KEM and RSA", s);
    const i = pick.valueAsNumber;
    key.replaceChildren(...SERIES.map(({ name, cls, sizes, quantum: q }) => {
      const item = el("div", cls);
      const broken = quantum.checked && q === "broken";
      item.append(el("b", "", name), el("span", "", broken ? "broken at any size" : `${num(sizes[i])}-bit key`));
      return item;
    }));
    note.textContent = quantum.checked
      ? "RSA and elliptic curves drop to the floor, and a bigger key doesn't save them. AES loses half its strength on paper. ML-KEM was built for this."
      : `For the same strength, an RSA key is ${Math.round(SERIES[3].sizes[i] / SERIES[1].sizes[i])} times longer than an elliptic curve key.`;
  };
  const key = el("div", "series");
  const simple = rich("p", "plain", "Higher is harder to break. Farther right means a longer key, which is slower and takes more space. The best place to be is top left.");
  const formal = rich("p", "adv", "Security strength s means the best known attack costs about 2^s operations. RSA needs disproportionately longer keys because the number field sieve is sub-exponential, so each extra bit of modulus buys less. Curves follow s = n/2 (Pollard rho) and AES s = n. That puts 256-bit strength at a 512-bit curve, though the NIST curve used in practice, P-521, has 521 bits. ML-KEM points are public-key sizes at the NIST category matching AES-128, 192 and 256. The quantum view applies Shor to RSA and curves, and counts Grover as a full halving, which overstates its practical effect.");
  card.append(el("h2", "", "How strong is each key?"), simple, formal, controls, key, chart, note);
  drawToFit(chart, draw, signal);
  return card;
}
