import { mcDecrypt, mcEncrypt, SCRAMBLED, TIDY } from "../crypto/mceliece";
import { CHECKS, encode, locateError, syndrome } from "../crypto/hamming";
import { level } from "../level";
import { scene } from "../scene";
import { el, select, svg, text, type Viz } from "../ui";

const NAMES = ["d1", "d2", "d3", "d4", "p1", "p2", "p3"];

export const codes: Viz = {
  id: "codes",
  name: "Error-correcting codes",
  full: "Used by Classic McEliece, after Robert McEliece",
  group: "Less common",
  job: "Quantum-safe encryption",
  quick: "Codes add spare bits so that damaged messages can be repaired. McEliece encryption damages the message on purpose. Repairing it is easy if you know the code's hidden structure, and hopeless if you don't.",
  facts: {
    used: "Rare for encryption, because the public keys are huge. The repair codes themselves are in every phone, disk and QR code.",
    lock: "Decoding a code that looks random.",
    quantum: "Believed safe.",
  },
  more: [
    { title: "How big are the real numbers?", text: "The smallest Classic McEliece setting uses 3,488-bit codewords with 64 errors. Its public key is 261,120 bytes, against 32 for X25519, though each ciphertext is only 96 bytes." },
    { title: "A long track record", text: "Robert McEliece proposed it in 1978. The core idea has held up since then, with only moderate increases in key size." },
    { title: "The names you'll see", text: "Classic McEliece is the conservative choice, and became an ISO standard in 2026. HQC is a newer code-based design with far smaller keys, which NIST selected in 2025 as a backup for ML-KEM." },
    { title: "This is a teaching code", text: "The 7-bit Hamming code here shows how repair works. It is not secure for encryption. McEliece uses a stronger family called Goppa codes." },
  ],
  mount(ctx) {
    const options: Record<string, string> = Object.fromEntries(Array.from({ length: 16 }, (_, v) => {
      const s = v.toString(2).padStart(4, "0");
      return [`m${s}`, s];
    }));
    const msg = select(ctx, "Message (4 bits)", options, "m1011", () => redraw());
    const spot = select(ctx, "Bit that Bob damages", { p0: "1st", p1: "2nd", p2: "3rd", p3: "4th", p4: "5th", p5: "6th", p6: "7th" }, "p4", () => redraw());
    const errors = new Set<number>([2]);
    const flip = (target: EventTarget | null) => {
      const bit = (target as Element).closest("[data-bit]")?.getAttribute("data-bit");
      if (bit == null || ctx.step < 3 || ctx.step > 6) return;
      if (!errors.delete(+bit)) errors.add(+bit);
      redraw();
      ctx.stage.querySelector<SVGElement>(`[data-bit="${bit}"]`)?.focus();
    };
    ctx.stage.addEventListener("click", (e) => flip(e.target));
    ctx.stage.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      flip(e.target);
    });

    let codesOpen = false;
    const redraw = ctx.onDraw((w) => {
      const at = ctx.step;
      const simple = level() === "simple";
      spot.show(at === 7 && !simple);
      msg.show(at <= 2 || (at === 7 && !simple));
      const sent = encode([...msg.value.slice(1)].map(Number));
      const got = sent.map((b, i) => (errors.has(i) ? b ^ 1 : b));
      const syn = syndrome(got);
      const found = locateError(got);
      const fixed = got.map((b, i) => (i === found ? b ^ 1 : b));
      const ok = fixed.every((b, i) => b === sent[i]);
      const shown = at <= 2 ? sent : at === 6 ? fixed : got;
      const checks = at === 6 ? syndrome(fixed) : syn;

      const h = Math.min(w * 0.95, 500);
      const u = h / 100;
      const pos = (x: number, y: number): [number, number] => [w / 2 + x * u, y * u];
      const circles = [pos(-15, 36), pos(15, 36), pos(0, 62)];
      // Bits sit where their circles overlap: d1 in 1+2, d2 in 1+3, d3 in 2+3, d4 in all three.
      const spots = [pos(0, 19), pos(-17, 54), pos(17, 54), pos(0, 43), pos(-28, 28), pos(28, 28), pos(0, 78)];
      let s = circles.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${29 * u}" class="venn ${at >= 4 && checks[i] ? "broken" : ""}"/>`).join("");
      const r = Math.max(6.2 * u, 18);
      spots.forEach(([x, y], i) => {
        if (at === 1 && i > 3) return;
        const cls = at >= 5 && i === found ? "fill result" : at >= 3 && at < 6 && errors.has(i) ? "fill secret" : at === 2 && i > 3 ? "fill public" : "bit";
        const live = at >= 3 && at <= 6;
        s += `<g ${live ? `data-bit="${i}" tabindex="0" role="button" aria-label="${NAMES[i]} is ${shown[i]}, flip it"` : ""}><circle cx="${x}" cy="${y}" r="${r}" class="${cls}"/>`;
        s += text(x, y + 7, shown[i], cls === "bit" ? "digit" : "digit on") + "</g>" + (simple ? "" : text(x, y + r + 15, NAMES[i], "muted"));
      });
      if (at >= 4) {
        const labels: [number, number, string][] = [[...pos(-30, 5), "middle"], [...pos(30, 5), "middle"], [...pos(0, 97), "middle"]];
        labels.forEach(([x, y, a], i) => (s += text(x, y, checks[i] ? "✗ odd" : "✓ even", "tag", a)));
      }
      const damage = +spot.value.slice(1);
      const { word, sent: cipher } = mcEncrypt(sent.slice(0, 4), damage);
      const alice = mcDecrypt(cipher);
      if (at === 7 && simple) ctx.stage.replaceChildren(scene(
        [{ art: "person", name: "Bob", says: ["Damages his message on purpose"] }, { art: "person", name: "Alice", says: ["Knows the pattern, so she can repair it"], badge: { art: "key" } }],
        [{ text: "m#et @t no?n", art: "torn", role: "public" }], { label: "A spy sees", sees: "damage with no pattern" }));
      else if (at === 7) {
        const code = (title: string, role: string, rows: number[][]) => {
          const fig = el("figure");
          const cells = el("div", "code");
          rows.flat().forEach((b) => cells.append(el("span", b ? role : "", String(b))));
          fig.append(el("figcaption", "", title), cells);
          return fig;
        };
        const pair = el("div", "pair");
        pair.append(code("Private: tidy code", "secret", TIDY), code("Public: scrambled", "public", SCRAMBLED));
        const rows = el("div", "bitrows");
        const row = (label: string, bits: number[], cls: (i: number) => string) => {
          rows.append(el("b", "", label));
          for (let i = 0; i < 7; i++) rows.append(i < bits.length ? el("span", cls(i), String(bits[i])) : el("i"));
        };
        row("Bob encodes", word, () => "");
        row("Bob damages", cipher, (i) => (i === damage ? "secret" : "public"));
        row("Alice unscrambles", alice.unscrambled, (i) => (i === alice.at ? "secret" : ""));
        row("Alice repairs", alice.repaired, (i) => (i === alice.at ? "result" : ""));
        row("Message", alice.message, () => "result");
        const more = document.createElement("details");
        more.open = codesOpen;
        more.addEventListener("toggle", () => (codesOpen = more.open));
        more.append(el("summary", "", "Show the two codes"), pair);
        ctx.stage.replaceChildren(rows, more);
      }
      else ctx.stage.innerHTML = svg(w, h, "Three overlapping circles with seven bits", s).replace('role="img"', 'role="group"');

      const [d1, d2, d3, d4] = sent;
      return [
        { title: "Start with four message bits", quick: "Place them where the three circles overlap.", math: [`d1 d2 d3 d4 = ${sent.slice(0, 4).join(" ")}`],
          detail: ["Each data bit sits in at least two circles, and each sits in a different combination of them. That difference is what makes repair possible."] },
        { title: "Add three check bits", quick: "Choose each one so its circle holds an even number of 1s.", math: [`p1: ${d1} + ${d2} + ${d4} → ${sent[4]}`, `p2: ${d1} + ${d3} + ${d4} → ${sent[5]}`, `p3: ${d2} + ${d3} + ${d4} → ${sent[6]}`, `Codeword: ${sent.join(" ")}`],
          detail: ["If the three data bits in a circle already add up to an even number, its check bit is 0. If not, it is 1.", "Seven bits now carry four bits of information. The spare three pay for the repair."] },
        { title: "Damage the message", quick: "Click any bit to flip it. One flip is repairable.", math: [`Sent:     ${sent.join(" ")}`, `Received: ${got.join(" ")}`, `Flipped: ${[...errors].sort().map((i) => NAMES[i]).join(", ") || "none"}`],
          detail: ["On a radio link, noise does this by accident. In McEliece, the sender does it deliberately to hide the message."] },
        { title: "Check each circle", quick: "A circle with an odd number of 1s has a problem.", math: CHECKS.map((c, i) => `Circle ${i + 1}: ${c.map((b) => got[b]).join(" + ")} = ${c.reduce((t, b) => t + got[b], 0)}, ${syn[i] ? "odd ✗" : "even ✓"}`),
          detail: ["The receiver doesn't know which bits were flipped. They only need to count."] },
        { title: "Find the culprit", quick: "Exactly one bit sits in all the broken circles and none of the good ones.", math: [found < 0 ? "No broken circles, so nothing to fix" : `Broken circles ${syn.map((v, i) => (v ? i + 1 : 0)).filter(Boolean).join(" and ")} → ${NAMES[found]}`],
          detail: ["Try flipping different single bits. Each gives its own pattern of broken circles, seven patterns for seven bits."] },
        { title: "Flip it back", quick: ok ? "The original message is recovered." : "With too many errors, the repair picks the wrong bit.", math: [`Repaired: ${fixed.join(" ")}`, ok ? "✓ Matches what was sent" : "✗ Doesn't match what was sent"],
          detail: ["This code repairs one error. Add a second flip and it confidently “repairs” the wrong bit. Bigger codes handle more."] },
        { title: "Make it encryption", quick: "Hide the tidy structure, and only you can do the repair.", math: [`Bob sends ${cipher.join(" ")}`, `Alice recovers ${alice.message.join(" ")}`],
          detail: ["To encode, Bob adds together the public rows picked out by the 1s in his message. An even total gives 0 and an odd total gives 1.", "Alice makes the public code by mixing the rows of her tidy one and shuffling its columns. Only she knows how, so only she can put the bits back in the order where the circle check works.", "Alice scrambles a large code so that it looks random and publishes it. Bob encodes his message with it and adds as many errors as the code can handle.", "Alice unscrambles and repairs as above. A spy sees a random-looking code with dozens of errors, and the best known approach is little better than guessing where they are."] },
      ];
    });
  },
};
