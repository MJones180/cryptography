import { addMod, addReal, curvePoints, multiples, type MaybePoint, type Point } from "../crypto/ecc";
import { mod, modInv } from "../crypto/math";
import { level } from "../level";
import { dot, line, slider, svg, tag, text, whoKnows, type Viz } from "../ui";

const REAL = { a: -2, b: 2 };
const FINITE = { a: 1, b: 4, p: 97 };
const PTS = curvePoints(FINITE);
const G: Point = { x: 0, y: 2 };
const KEYS = multiples(G, FINITE);
const ORDER = KEYS.length + 1;
const f = (x: number) => x ** 3 + REAL.a * x + REAL.b;
const xy = (Q: MaybePoint, digits = 0) => (Q ? `(${Q.x.toFixed(digits)},\u00a0${Q.y.toFixed(digits)})` : "the zero point");

export const ecc: Viz = {
  id: "elliptic-curves",
  name: "Elliptic curves (ECC)",
  full: "ECC, short for Elliptic Curve Cryptography",
  group: "Used everywhere",
  job: "Agreeing on a key, signatures",
  ownColors: { simple: [3, 4, 5], advanced: [3, 4, 5] },
  quick: "Start at a point on a curve and jump to a new point, over and over, by a simple drawing rule. Your private key is the number of jumps; your public key is where you land. Seeing the landing spot doesn't reveal how many jumps it took.",
  facts: {
    used: "Almost everywhere: X25519 and ECDSA in HTTPS, passkeys, Apple and Android devices, Signal and Bitcoin. US agencies now say to move off the smaller curves.",
    lock: "The elliptic curve discrete logarithm: given G and k × G, find k.",
    quantum: "Broken by a large quantum computer.",
  },
  more: [
    { title: "Are they still safe?", text: "Nobody has published a break. But in December 2026, US agencies said to move off smaller curves such as Ed25519 and P-256. P-384 is still allowed for now, as a step toward quantum-safe algorithms.", link: ["curves", "Which curves are safe?"] },
    { title: "How it relates to Diffie–Hellman", text: "It's the same exchange with a different kind of step. Diffie–Hellman multiplies numbers; this jumps along a curve. Curve jumps are harder to undo, so the keys can be far smaller." },
    { title: "How big are the real numbers?", text: "Real curves use a prime of about 77 digits (256 bits). The best published attack takes about 2^128 steps. A 32-byte curve key is roughly as strong as a 384-byte RSA key." },
    { title: "The names you'll see", text: "ECDH and X25519 agree on keys. ECDSA and Ed25519 make signatures. P-256, secp256k1 (Bitcoin) and Curve25519 are particular curves." },
    { title: "What can go wrong", text: "ECDSA needs a fresh random number for every signature. Sony reused one on the PlayStation 3, and that exposed its private signing key. Ed25519 avoids that problem by design, though its smaller size means it is now being phased out." },
  ],
  mount(ctx) {
    const name = (advanced: string, simple: string) => (level() === "simple" ? simple : advanced);
    let P: Point = { x: -1, y: Math.sqrt(3) };
    const n = slider(ctx, { label: "Multiple of P", min: 2, max: 8, value: 4, play: 900 }, () => redraw());
    const k = slider(ctx, { label: "Alice's private key k", min: 2, max: ORDER - 1, value: 13, play: 350 }, () => redraw());
    const j = slider(ctx, { label: "Bob's private key", min: 2, max: ORDER - 1, value: 29 }, () => redraw());

    // Dragging slides P along the curve.
    const move = (e: PointerEvent) => {
      if (ctx.step < 2 || ctx.step > 5 || (e.type === "pointermove" && !e.buttons)) return;
      const box = ctx.stage.getBoundingClientRect();
      const x = Math.min(Math.max(((e.clientX - box.left) / box.width) * 8 - 3, -1.7), 2);
      P = { x, y: Math.sqrt(f(x)) * (e.clientY - box.top > box.height / 2 ? -1 : 1) };
      redraw();
    };
    ctx.stage.addEventListener("pointerdown", (e) => {
      if (ctx.step >= 2 && ctx.step <= 5) ctx.stage.setPointerCapture(e.pointerId);
      move(e);
    });
    ctx.stage.addEventListener("pointermove", move);

    const drawReal = (w: number, h: number, hops: number, stage: "curve" | "point" | "hop") => {
      const [x0, x1] = [-3, 5];
      const X = (x: number) => ((x - x0) / (x1 - x0)) * w;
      const unit = Math.min(w / 8, h / 11);
      const Y = (y: number) => h / 2 - y * unit;
      let root = -3;
      for (let step = 1; step > 1e-7; step /= 2) while (f(root + step) < 0) root += step;
      const upper = Array.from({ length: 201 }, (_, i) => {
        const x = root + (x1 - root) * (i / 200) ** 2;
        return { x, y: Math.sqrt(Math.max(f(x), 0)) };
      });
      const outline = [...[...upper].reverse(), ...upper.map((p) => ({ x: p.x, y: -p.y }))];
      let s = line(0, Y(0), w, Y(0), "axis") + `<path class="curve" d="M${outline.map((p) => `${X(p.x)} ${Y(p.y)}`).join("L")}"/>`;
      if (stage === "curve") return s + text(w - 12, Y(0) - 10, "mirror line", "muted", "end");
      const all: MaybePoint[] = [P];
      while (all.length < hops) all.push(addReal(all[all.length - 1], P, REAL.a));
      const Q = all[all.length - 1];
      const prev = all[all.length - 2];
      if (stage === "hop" && prev && Q) {
        const slope = hops === 2 ? (3 * P.x ** 2 + REAL.a) / (2 * P.y) : (prev.y - P.y) / (prev.x - P.x);
        const on = (x: number) => Y(P.y + slope * (x - P.x));
        s += line(X(x0), on(x0), X(x1), on(x1), "stroke secret") + line(X(Q.x), Y(-Q.y), X(Q.x), Y(Q.y), "drop result");
        s += dot(X(Q.x), Y(-Q.y), 6, "ring", "The line meets the curve here, before mirroring");
        if (hops > 2) s += dot(X(prev.x), Y(prev.y), 7, "fill secret") + tag(X(prev.x), Y(prev.y), name(`${hops - 1}P`, "before"), w, prev.y < 0);
      }
      s += dot(X(P.x), Y(P.y), 9, "fill public") + tag(X(P.x), Y(P.y), name("P", "start"), w);
      if (stage === "hop" && Q) {
        const visible = X(Q.x) < w && Math.abs(Y(Q.y) - h / 2) < h / 2;
        s += dot(X(Q.x), Y(Q.y), 9, "fill result");
        s += visible ? tag(X(Q.x), Y(Q.y), name(`${hops}P`, "now"), w, Q.y < 0) : text(w - 10, 20, name(`${hops}P is outside this view`, "it landed outside this view"), "tag", "end");
      }
      return s;
    };

    const drawFinite = (w: number, h: number, marks: [Point, string, string][], trail: Point[] = []) => {
      const X = (x: number) => 18 + (x / 96) * (w - 36);
      const Y = (y: number) => h - 20 - (y / 96) * (h - 40);
      let s = line(0, Y(48.5), w, Y(48.5), "grid");
      for (const Q of PTS) s += dot(X(Q.x), Y(Q.y), 5, "node", xy(Q));
      if (trail.length > 1) {
        // Older hops fade, so the latest few can be followed.
        const hops = trail.length - 1;
        for (let i = 1; i <= hops; i++) {
          const [from, to] = [trail[i - 1], trail[i]];
          const age = hops - i;
          s += `<g opacity="${Math.max(0.12, 1 - age * 0.22).toFixed(2)}">${line(X(from.x), Y(from.y), X(to.x), Y(to.y), "stroke secret trail")}${dot(X(to.x), Y(to.y), 6, "fill secret")}</g>`;
        }
      }
      s += marks.map(([Q, , role]) => dot(X(Q.x), Y(Q.y), 11, `fill ${role}`)).join("");
      return s + marks.map(([Q, name, role]) => tag(X(Q.x), Y(Q.y), name, w, Y(Q.y) < 44 || (role === "result" && Y(Q.y) < h - 44))).join("");
    };

    const redraw = ctx.onDraw((w) => {
      const at = ctx.step;
      ctx.stage.classList.toggle("draggable", at >= 2 && at <= 5);
      n.show(at === 5);
      k.show(at === 7 || at === 8);
      j.show(at === 8);
      const [kv, jv] = [k.value, j.value];
      const [K, J] = [KEYS[kv - 1], KEYS[jv - 1]];
      const S = KEYS[((kv * jv) % ORDER) - 1];
      const viaBob = Array.from({ length: jv }).reduce<MaybePoint>((sum) => addMod(sum, K, FINITE), null);
      const h = Math.min(Math.max(w * 0.85, 340), 520);
      const start: [Point, string, string] = [G, name("G", "start"), "public"];
      ctx.stage.innerHTML = svg(w, h, "Elliptic curve point addition", [
        () => drawReal(w, h, 1, "curve"),
        () => drawReal(w, h, 1, "point"),
        () => drawReal(w, h, 2, "hop"),
        () => drawReal(w, h, 3, "hop"),
        () => drawReal(w, h, n.value, "hop"),
        () => drawFinite(w, h, [start, [KEYS[1], name("2G", "one jump"), "result"]]),
        () => drawFinite(w, h, [start, [K, name(`${kv}G`, "Alice stops here"), "public"]], KEYS.slice(0, kv)),
        () => drawFinite(w, h, [start, [K, "Alice", "public"], [J, "Bob", "public"], [S, name("shared key", "both end here"), "result"]]),
        () => drawFinite(w, h, [start, [K, name("? × G", "Alice stops here"), "public"]]),
      ][at - 1]());

      if (at >= 7 && level() === "advanced") {
        ctx.stage.append(whoKnows(
          at === 9 ? ["k = ?"] : [`k = ${kv}`, ...(at === 8 ? [`key = ${xy(S)}`] : [])],
          [`G = ${xy(G)}`, `Alice: ${xy(K)}`, ...(at === 8 ? [`Bob: ${xy(J)}`] : [])],
          at === 8 ? [`k = ${jv}`, `key = ${xy(S)}`] : [],
        ));
      }
      const inv = modInv(2 * G.y, 97);
      const slope = mod((3 * G.x ** 2 + FINITE.a) * inv, 97);
      const D = KEYS[1];
      return [
        { title: "Draw the curve", quick: "All points that fit one equation. The bottom half mirrors the top.", math: ["y² = x³ − 2x + 2"],
          detail: ["“Elliptic” is a historical name; the curve isn't an ellipse. Two features matter: it is symmetric top to bottom, and a straight line through two of its points meets it in one more place (apart from vertical lines)."] },
        { title: "Pick a starting point", quick: "This point is public, and everyone uses the same one. Drag P to try others.", math: [`P = ${xy(P, 2)}`],
          detail: ["Real standards fix both the curve and this point, so all users share them."] },
        { title: "First jump: add P to itself", quick: "Draw the line that just touches the curve at P. Where it hits again, mirror to the other half.", math: [`2P = ${xy(addReal(P, P, REAL.a), 2)}`],
          detail: ["The orange line only touches at P, so it is called a tangent. It crosses the curve in one other place, the open circle. Flip that straight across the mirror line and you have 2P.", "This is called “adding” because it follows the usual rules of addition: the order and grouping of jumps don't matter."] },
        { title: "Next jump: add P again", quick: "Now draw a line through 2P and P, find the third crossing, and mirror it.", math: [`3P = 2P + P = ${xy(addReal(addReal(P, P, REAL.a), P, REAL.a), 2)}`],
          detail: ["Every jump after the first one works like this: line, third crossing, mirror."] },
        { title: "Keep jumping", quick: "The landing point moves around with no obvious pattern. Press Play.", math: [`${n.value}P = ${n.value - 1}P + P`],
          detail: ["To jump a huge number of times you don't go one by one. Doubling gives 2P, 4P, 8P, 16P and so on, and adding a few of those reaches any total. Even a 77-digit number of jumps takes only a few hundred additions."] },
        { title: "Switch to whole numbers", quick: "Real systems use the same rule, but only remainders mod a prime. The smooth curve becomes scattered dots.", math: ["y² = x³ + x + 4 (mod 97)", `Slope at G: (3 × 0² + 1) ÷ (2 × 2) → 1 × ${inv} = ${slope} (mod 97)`, `x = ${slope}² − 0 − 0 → ${D.x},  y = ${slope} × (0 − ${D.x}) − 2 → ${D.y}`, `2G = ${xy(D)}`],
          detail: ["“mod 97” means keep only the remainder after dividing by 97. This avoids rounding errors and removes the smooth shape an attacker could use.", `Dividing by 4 becomes multiplying by ${inv}, because 4 × ${inv} = ${4 * inv} leaves remainder 1. The starting point is now called G, and the lines are done with algebra rather than drawn.`] },
        { title: "Make a key pair", quick: "The number of jumps is private. The landing point is public.", math: [`Private key: k = ${kv}`, `Public key: ${kv} × G = ${xy(K)}`],
          detail: ["The orange trail shows the jumps from G. Only the key's owner knows how many there were; others see only the landing point.", `The start itself counts as 1, so ${kv} × G is ${kv - 1} jumps after G.`] },
        { title: "Agree on a shared key", quick: "Swap public points, then each jumps from the other's point using their own secret count.", math: [`Alice sends ${xy(K)}, Bob sends ${xy(J)}`, `Alice: ${kv} × Bob's point = ${xy(S)}`, `Bob: ${jv} × Alice's point = ${xy(viaBob)}`],
          detail: [`Both end up at ${kv} × ${jv} × G, whichever order the jumps are made in. This is Diffie–Hellman on a curve, known as ECDH, and it starts most secure connections today.`] },
        { title: "See why a spy is stuck", quick: "Given only the start and the landing point, count the jumps.", math: [`? × G = ${xy(K)}`],
          detail: [`This toy curve has ${ORDER} points in its cycle, so you could try every count. A real one has about as many as there are atoms in the visible universe, give or take a few digits, and no known shortcut is close to practical.`] },
      ];
    });
  },
};
