import { pad, sha256, toBits, toHex, utf8 } from "../crypto/sha256";
import { level } from "../level";
import { mosaic, sequence, type Look } from "../simple";
import { glyph } from "../story";
import { el, line, showField, slider, svg, text, textInput, type Viz } from "../ui";

const REGS = "abcdefgh";
const word = (v: number) => v.toString(16).padStart(8, "0");
/** Keep to one 64-byte block so every step fits on screen. */
const bytes = (s: string) => utf8(s).slice(0, 55);

/** Between them, their hashes start with every possible hex digit, so no box is left empty. */
const WORDS = "apple river stone cloud tiger castle lemon pepper ocean dragon candle rocket galaxy garden carpet pencil silver monkey bridge honey coffee window planet bread impala eagle violin".split(" ");

export const sha: Viz = {
  id: "sha-256",
  name: "SHA-256",
  full: "Secure Hash Algorithm, 256-bit version",
  group: "Used everywhere",
  job: "Fingerprinting data",
  noSecrets: true,
  quick: "A hash function boils any input down to a 256-bit fingerprint. The same input always gives the same fingerprint, the smallest change gives a completely different one, and you can't work backwards. There is no key and nothing to decrypt.",
  facts: {
    used: "Everywhere: website certificates, software downloads, Bitcoin, backups, and inside nearly every signature.",
    lock: "One-way scrambling. No one knows how to find an input for a given fingerprint, or two inputs that share one.",
    quantum: "Holds up with plenty of margin.",
  },
  more: [
    { title: "Is it encryption?", text: "No. Encryption can be undone with a key. A hash has no key and no way back. A whole film is squeezed into the same 32 bytes as a single letter, so almost all of the film is gone." },
    { title: "What it's for", text: "Checking that a file hasn't changed, signing a short fingerprint in place of a long document, and linking blocks in a blockchain." },
    { title: "Don't use it alone for passwords", text: "It is so fast that attackers can try billions of guesses a second. Password storage uses deliberately slow functions such as Argon2 or bcrypt." },
    { title: "Relatives", text: "SHA-512 is a wider version. SHA-3 is a newer, different design kept as an alternative. MD5 and SHA-1 are older and broken: people have made different files with the same hash." },
  ],
  mount(ctx) {
    const a = textInput(ctx, "Input", "Hello, world", 50, () => redraw());
    const b = textInput(ctx, "Second input, to compare", "Hello, World", 50, () => redraw());
    const rounds = slider(ctx, { label: "Rounds completed", min: 0, max: 64, value: 5, play: 160 }, () => redraw());

    const registers = (now: number[], before?: number[]) => {
      const box = el("div", "registers");
      now.forEach((v, i) => box.append(el("b", "", REGS[i]), el("span", before && (i === 0 || i === 4) ? "result" : "", word(v))));
      return box;
    };

    /** Where each value goes in one round. */
    const flow = (w: number, before: number[], after: number[], message: string) => {
      const bw = Math.min(w * 0.36, 150);
      const [row, top] = [44, 104];
      const y = (i: number) => top + i * row;
      const box = (x: number, i: number, v: number, fresh: boolean) =>
        `<rect x="${x}" y="${y(i) - 17}" width="${bw}" height="34" rx="10" class="${fresh ? "fill result" : "bit"}"/>` +
        text(x + bw / 2, y(i) + 6, `${REGS[i]} ${word(v)}`, `mono ${fresh ? "on" : ""}`);
      const right = w - bw;
      let s = "";
      for (let i = 0; i < 7; i++) if (i !== 3) s += line(bw + 4, y(i), right - 4, y(i + 1), "move");
      for (const i of [0, 4]) s += `<path d="M${w / 2} 44C${w / 2} ${y(i)} ${w / 2} ${y(i)} ${right - 4} ${y(i)}" class="stroke result"/>`;
      s += `<rect x="${w / 2 - 152}" y="4" width="304" height="40" rx="20" class="fill public"/>` + text(w / 2, 30, `mix: ${message} + all 8 values`, "mono on");
      s += text(bw / 2, 76, "Before", "mid") + text(right + bw / 2, 76, "After", "mid");
      before.forEach((v, i) => (s += box(0, i, v, false)));
      after.forEach((v, i) => (s += box(right, i, v, i === 0 || i === 4)));
      ctx.stage.innerHTML = svg(w, y(7) + 22, "Values a to h moving down one place, with new a and e", s);
    };

    const prints = (...parts: HTMLElement[]) => {
      const row = sequence(...parts);
      row.classList.add("prints");
      return row;
    };

    const redraw = ctx.onDraw((w) => {
      const at = ctx.step;
      rounds.show(at === 5);
      const simple = level() === "simple";
      showField(a, [1, 2, 7, 8].includes(at));
      showField(b, at === 7);
      const [ma, mb] = [bytes(a.value), bytes(b.value)];
      const block = pad(ma);
      const trace: number[][] = [];
      const [ha, hb] = [sha256(ma, 64, (r) => trace.push(r)), sha256(mb)];
      const [ba, bb] = [toBits(ha), toBits(hb)];
      const changed = ba.filter((v, i) => v !== bb[i]).length;
      const r = rounds.value;
      const last = trace[64];

      const char = (v: number) => (v > 32 && v < 127 ? String.fromCharCode(v) : "");
      const values = (regs: number[], title: string, mark?: Look["mark"]) => mosaic(regs.flatMap((v) => [v >>> 24, (v >>> 16) & 255, (v >>> 8) & 255, v & 255]), 4, title, { mark });
      const print = (hash: Uint8Array, title: string) => mosaic([...hash], 8, title);
      const fresh = (t: number) => t >> 2 === 0 || t >> 2 === 4;
      if (at === 1) {
        const box = el("div", "letters");
        ma.forEach((v) => {
          const c = el("div");
          c.append(el("b", "", v > 32 && v < 127 ? String.fromCharCode(v) : v === 32 ? "space" : "·"), el("span", "", simple ? String(v) : toHex([v])));
          box.append(c);
        });
        ctx.stage.replaceChildren(box);
      }
      if (at === 2) {
        const role = (i: number) => (i < ma.length ? "public" : i === ma.length ? "result" : i >= 56 ? "length" : "blank");
        const box = simple ? mosaic([...block], 16, "", { role, letters: [...block].map((v, i) => (i < ma.length ? char(v) : "")), wide: true }) : el("div", "bytes");
        if (!simple) block.forEach((v, i) => box.append(el("span", role(i), toHex([v]))));
        const key = el("p", "caption swatches");
        key.append(el("span", "public", "message"), el("span", "result", "end marker"), el("span", "blank", simple ? "blanks" : "zeros"), el("span", "length", "length"));
        ctx.stage.replaceChildren(box, key);
      }
      if (at === 3) ctx.stage.replaceChildren(simple ? values(trace[0], "Eight starting rows") : registers(trace[0]));
      if (at === 4 && simple) {
        const piece = el("div", "piece");
        piece.append(el("b", "message", block.slice(0, 4).reduce((s, v) => s + (char(v) || "·"), "")), glyph("arrow"));
        ctx.stage.replaceChildren(sequence(values(trace[0], "Before"), piece, values(trace[1], "After one stir", fresh)));
      }
      if (at === 4 && !simple) flow(w, trace[0], trace[1], toHex(block.slice(0, 4)));
      if (at === 5) ctx.stage.replaceChildren(simple ? values(trace[r], `After ${r} of 64 stirs`, r ? fresh : undefined) : registers(trace[r], r ? trace[r - 1] : undefined));
      if (at === 6 && simple) {
        ctx.stage.replaceChildren(sequence(values(last, "After 64 stirs"), "plus", values(trace[0], "Starting rows"), "arrow", mosaic([...ha], 4, "Fingerprint")), el("p", "print", toHex(ha)));
      }
      if (at === 6 && !simple) {
        const box = el("div", "sum");
        box.append(...["", "after round 64", "+ start", "= hash"].map((t) => el("b", "", t)));
        [...REGS].forEach((name, i) => box.append(el("b", "", name), el("span", "", word(last[i])), el("span", "", word(trace[0][i])), el("span", "result", toHex(ha.slice(i * 4, i * 4 + 4)))));
        ctx.stage.replaceChildren(box);
      }
      if (at === 7) {
        const grid = el("div", "bits");
        ba.forEach((v, i) => grid.append(el("span", v !== bb[i] ? "result" : "")));
        ctx.stage.replaceChildren(simple ? prints(print(ha, `“${a.value}”`), print(hb, `“${b.value}”`)) : grid);
      }
      if (at === 8) {
        const box = el("div", `bins${simple ? " few" : ""}`);
        // Simple sorts by the first two bits, which is enough to make the point with four boxes.
        const bucket = (hash: Uint8Array) => (simple ? `Box ${(hash[0] >> 6) + 1}` : toHex(hash)[0]);
        const mine = bucket(ha);
        for (const digit of simple ? ["Box 1", "Box 2", "Box 3", "Box 4"] : "0123456789abcdef") {
          const bin = el("div", digit === mine ? "result" : "");
          bin.append(el("b", "", digit));
          if (digit === mine) bin.append(el("strong", "", a.value || "(empty)"));
          const words = WORDS.filter((t) => t !== a.value && bucket(sha256(utf8(t))) === digit).map((t) => el("span", "", t));
          bin.append(...(words.length || digit === mine || !simple ? words : [el("em", "", "empty for now")]));
          box.append(bin);
        }
        ctx.stage.replaceChildren(box);
      }

      return [
        { title: "Turn the text into bytes", quick: "Each character becomes a number, written here as two hex digits.", math: [`${ma.length} bytes = ${ma.length * 8} bits`],
          detail: ["Hex digits count 0–9 then a–f, so two of them cover 0 to 255. Files, images and video are already bytes and skip this step."] },
        { title: "Pad to a full block", quick: "Add an end marker, then zeros, then the message length, to reach exactly 64 bytes.", math: [`${ma.length} message + 1 marker + ${55 - ma.length} zeros + 8 length = 64 bytes`],
          detail: ["SHA-256 works on 64-byte blocks. Including the length ensures that two different messages never pad to the same block. A long file becomes many blocks, processed one after another."] },
        { title: "Set eight starting values", quick: "They are fixed, public and the same for everyone.", math: [`a = ${word(trace[0][0])}, from the square root of 2`],
          detail: ["Each is 32 bits taken from the square root of one of the first eight primes. Using such ordinary numbers shows that the designers didn't hide a trick in them."] },
        { title: "Run one mixing round", quick: "Shift every value down one place, and mix in 4 bytes of the message to make a new a and e.", math: [`b, c, d take the old a, b, c`, `f, g, h take the old e, f, g`, `new a = ${word(trace[1][0])}`, `new e = ${word(trace[1][4])}`],
          detail: ["The highlighted values are new; the others only moved. The new values come from rotating bits, adding, and choosing bits from one value depending on another.", "Adding keeps only the lowest 32 bits. A single round could still be run backwards by someone who knew the message piece. Step 6 is what closes that door."] },
        { title: "Repeat 64 times", quick: "Press Play. By the end every message bit has influenced every value.", math: [`After round ${r}: a = ${word(trace[r][0])}, e = ${word(trace[r][4])}`],
          detail: ["The first 16 rounds use the block's 16 pieces directly. The other 48 use new pieces blended from earlier ones, so each byte is used many times."] },
        { title: "Add the starting values back", quick: "Add step 3's values to the final ones and join the eight results.", math: [`a: ${word(last[0])} + ${word(trace[0][0])} → ${toHex(ha.slice(0, 4))}`, `${toHex(ha).slice(0, 32)}\n${toHex(ha).slice(32)}`],
          detail: ["Rounds alone could be run backwards. Adding the start back in breaks that, and it is what makes the function one-way.", "With more blocks, this result becomes the starting point for the next one."] },
        { title: "Change one letter", quick: "Highlighted bits differ between the two inputs' hashes. About half always do.", math: [`${changed} of 256 bits differ (${Math.round((changed / 256) * 100)}%)`, `First:  ${toHex(ha).slice(0, 16)}…`, `Second: ${toHex(hb).slice(0, 16)}…`],
          detail: ["Half is what you'd expect from two unrelated random results. So a near miss gives no hint that you're close to the right input."] },
        { title: "See why it can't be undone", quick: "All you can do is guess an input, hash it and compare.", math: ["Find an input for a given hash: about 2^256 tries", "Find any two inputs with the same hash: about 2^128 tries"],
          detail: ["The picture keeps only the first digit of each hash, so there are just 16 possible results and inputs quickly share a box. Knowing the digit doesn't tell you which input made it. The full hash has 2^256 boxes, so in practice nobody has ever found two inputs in the same one.", "Guessing does work if the input is short or common, such as a weak password. The function is only as hard to reverse as its input is to guess."] },
      ];
    });
  },
};
