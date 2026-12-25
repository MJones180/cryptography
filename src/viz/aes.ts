import { aesTrace } from "../crypto/aes";
import { toHex, utf8 } from "../crypto/sha256";
import { level } from "../level";
import { mosaic, sequence, type Look } from "../simple";
import { el, showField, slider, textInput, type Viz } from "../ui";

const bytes16 = (s: string) => {
  const out = new Uint8Array(16);
  out.set(utf8(s).slice(0, 16));
  return out;
};
const hex = (v: number) => toHex([v]);
const bin = (v: number) => v.toString(2).padStart(8, "0");

export const aes: Viz = {
  id: "aes",
  name: "AES",
  full: "Advanced Encryption Standard",
  group: "Used everywhere",
  job: "Encrypting the actual data",
  ownColors: { advanced: [1, 2, 6] },
  quick: "Both sides share one secret key. AES arranges the message in a 4 × 4 square of bytes and scrambles it with four simple moves, repeated for 10 rounds. With the key, every move can be run in reverse.",
  facts: {
    used: "Everywhere. It encrypts most web traffic, Wi-Fi and disks, and processors have special instructions for it.",
    lock: "No single math problem. Thorough scrambling means the best practical attack is trying keys: 2^128 of them.",
    quantum: "Holds up. AES-256 keeps a very large margin.",
  },
  more: [
    { title: "Where does the shared key come from?", text: "Usually from Diffie–Hellman or ML-KEM at the start of a connection. Those are slow, so they only deliver the key, and AES handles the rest at gigabytes per second." },
    { title: "Messages longer than 16 bytes", text: "A “mode” links the blocks. The usual choice is GCM, which also detects tampering. Encrypting each block separately (ECB) is a classic mistake because identical blocks give identical output." },
    { title: "Key sizes", text: "AES-128 does 10 rounds, AES-192 does 12 and AES-256 does 14. The moves are the same." },
    { title: "The main alternative", text: "ChaCha20-Poly1305 does the same job and is faster on devices without AES hardware. Both are standard in HTTPS." },
  ],
  mount(ctx) {
    const plain = textInput(ctx, "Message (up to 16 bytes)", "attack at dawn!!", 16, () => redraw());
    const key = textInput(ctx, "Key (up to 16 bytes)", "sixteen-byte key", 16, () => redraw());
    const byte = slider(ctx, { label: "Byte to follow", min: 1, max: 16, value: 2 }, () => redraw());
    const rounds = slider(ctx, { label: "Rounds completed", min: 0, max: 10, value: 3, play: 700 }, () => redraw());

    const undo = slider(ctx, { label: "Steps undone", min: 0, max: 11, value: 11, play: 600 }, () => redraw());

    const grid = (state: number[], title: string, cls: (i: number) => string, tip?: (i: number) => string) => {
      const fig = el("figure");
      const box = el("div", "state");
      for (let r = 0; r < 4; r++)
        for (let c = 0; c < 4; c++) {
          const i = r + 4 * c;
          const cell = el("span", cls(i), hex(state[i]));
          if (tip) cell.dataset.tip = tip(i);
          box.append(cell);
        }
      fig.append(el("figcaption", "", title), box);
      return fig;
    };

    const redraw = ctx.onDraw(() => {
      const at = ctx.step;
      rounds.show(at === 7 || at === 8);
      const simple = level() === "simple";
      byte.show(at <= 6 && !simple);
      [plain, key].forEach((f) => showField(f, at === 1));
      undo.show(at === 9);
      const pick = byte.value - 1;
      const [r, c] = [pick % 4, Math.floor(pick / 4)];
      // Where the byte sits once its row has slid left by r.
      const moved = r + 4 * ((c - r + 4) % 4);
      const [p1, k] = [bytes16(plain.value), bytes16(key.value)];
      const p2 = p1.slice();
      p2[0] ^= 1;
      const [t1, t2] = [aesTrace(p1, k), aesTrace(p2, k)];
      const [input, first, sub, shift, mix, add] = t1.map((s) => s.state);
      const end = (r: number) => t1.findLastIndex((s) => s.round === r);
      const n = end(rounds.value);
      const differs = t1[n].state.map((b, i) => b !== t2[n].state[i]);
      const cipher = t1[40].state;

      // Tiles run along each row; the state is stored column by column.
      const place = Array.from({ length: 16 }, (_, t) => (t >> 2) + 4 * (t & 3));
      const letters = (b: ArrayLike<number>) => place.map((i) => (b[i] > 32 && b[i] < 127 ? String.fromCharCode(b[i]) : ""));
      const square = (state: ArrayLike<number>, title: string, look: Look = {}) => mosaic(place.map((i) => state[i]), 4, title, look);
      const text = (state: ArrayLike<number>, title: string, secret = false) => square(state, title, { letters: letters(state), secret });
      const tiles = (): HTMLElement => {
        const marked = (test: (i: number) => boolean): Look => ({ mark: (t) => test(place[t]) });
        const done = undo.value;
        switch (at) {
          case 1: return sequence(text(p1, "Your message"), text(k, "The password", true));
          case 2: return sequence(text(p1, "Message"), "plus", text(k, "Password", true), "arrow", square(first, "Mixed"));
          case 3: return sequence(square(first, "Before", marked((i) => i === pick)), "arrow", square(sub, "After", marked((i) => i === pick)));
          case 4: return sequence(square(sub, "Before", marked((i) => i % 4 === r)), "arrow", square(shift, "After", marked((i) => i % 4 === r)));
          case 5: return sequence(square(shift, "Before", marked((i) => i >> 2 === moved >> 2)), "arrow", square(mix, "After", marked((i) => i >> 2 === moved >> 2)));
          case 6: return sequence(square(mix, "So far"), "plus", square(t1[5].key!, "Password, new version", { secret: true }), "arrow", square(add, "Mixed again"));
          case 7: return sequence(text(p1, "Your message"), "arrow", square(t1[n].state, `After round ${rounds.value}`));
          case 8: return sequence(square(t1[n].state, "Message one"), square(t2[n].state, "Message two"), "arrow", square(input, "What differs", { role: (t) => (differs[place[t]] ? "result" : "same") }));
          default: return sequence(square(cipher, "Scrambled"), "arrow", done === 11 ? text(input, "Your message") : square(t1[end(10 - done)].state, done ? `${done} rounds undone` : "Nothing undone yet"));
        }
      };
      const pair = el("div", "pair");
      const only = (at: number, role: string) => (i: number) => (i === at ? role : "");
      const row = (i: number) => (i % 4 === r ? "result" : "");
      const column = (i: number) => (i >> 2 === moved >> 2 ? "result" : "");
      const xor = (before: number[], kState: number[], after: number[], i: number) => {
        pair.classList.add("three");
        pair.append(grid(before, "Before", only(i, "result")), grid(kState, "⊕ round key", only(i, "secret")), grid(after, "After", only(i, "result")));
      };
      if (at === 1) pair.append(grid([...p1], "Message", only(pick, "result"), (i) => `byte ${i + 1}`), grid([...k], "Key", only(pick, "secret")));
      if (at === 2) xor(input, t1[1].key!, first, pick);
      if (at === 3) pair.append(grid(first, "Before", only(pick, "result")), grid(sub, "After", only(pick, "result")));
      if (at === 4) pair.append(grid(sub, "Before", row), grid(shift, "After", row));
      if (at === 5) pair.append(grid(shift, "Before", column), grid(mix, "After", column));
      if (at === 6) xor(mix, t1[5].key!, add, moved);
      if (at === 7) pair.append(grid(input, "Message", () => ""), grid(t1[n].state, rounds.value === 10 ? "Ciphertext" : `After round ${rounds.value}`, () => (rounds.value === 10 ? "public" : "")));
      if (at === 8) pair.append(...[t1, t2].map((t, v) => grid(t[n].state, v ? "One bit changed" : "Original", (i) => (differs[i] ? "result" : ""))));
      const back = undo.value;
      const undone = back === 11 ? input : t1[end(10 - back)].state;
      if (at === 9) pair.append(grid(cipher, "Ciphertext", () => "public"), grid(undone, back === 11 ? "Message again" : back ? `${back} rounds undone` : "Nothing undone yet", () => (back === 11 ? "result" : "")));
      ctx.stage.replaceChildren(simple ? tiles() : pair);

      const col = [0, 1, 2, 3].map((i) => hex(shift[moved - r + ((r + i) % 4)]));
      const inRow = [0, 1, 2, 3].map((i) => r + 4 * i);
      const char = p1[pick] > 32 && p1[pick] < 127 ? `“${String.fromCharCode(p1[pick])}”` : "(a space or blank)";
      return [
        { title: "Arrange the message in a square", quick: "Sixteen bytes fill a 4 × 4 square, column by column. The key gets the same layout.", math: [`Byte ${pick + 1} is ${char}, written ${hex(p1[pick])}`],
          detail: ["Each box is one byte, a number from 0 to 255. It is written as two hex digits, which count 0–9 then a–f, so ff is 255.", "Longer messages are cut into 16-byte blocks. The highlighted boxes are the ones worked through in each step."] },
        { title: "Mix in the key", quick: "Combine each message byte with the key byte in the same position.", math: [`${bin(input[pick])}  message ${hex(input[pick])}`, `${bin(k[pick])}  key ${hex(k[pick])}`, `${bin(first[pick])}  result ${hex(first[pick])}`],
          detail: ["The operation is XOR, written ⊕. Compare two bits: same gives 0, different gives 1. Doing it twice with the same key gets you back to the start, which is how decryption undoes it."] },
        { title: "Swap every byte (SubBytes)", quick: "Look each byte up in a fixed, public table and replace it.", math: [`${hex(first[pick])} → ${hex(sub[pick])}`],
          detail: ["The table was designed so that the output has no simple relation to the input. Without this move, AES would be plain linear algebra and easy to solve."] },
        { title: "Slide the rows (ShiftRows)", quick: "Row 1 stays. Row 2 slides left by 1, row 3 by 2, row 4 by 3.", math: [`Row ${r + 1}: ${inRow.map((i) => hex(sub[i])).join(" ")} → ${inRow.map((i) => hex(shift[i])).join(" ")}`, r ? `Slides left by ${r}` : "The top row doesn't move. Follow byte 2, 3 or 4 to see one that does"],
          detail: ["Bytes pushed off the left come back on the right. This spreads the bytes of each column over all four columns."] },
        { title: "Blend the columns (MixColumns)", quick: "Every byte in a column is replaced by a mix of all four.", math: [`Row ${r + 1} = 2·${col[0]} ⊕ 3·${col[1]} ⊕ ${col[2]} ⊕ ${col[3]} = ${hex(mix[moved])}`],
          detail: ["The multiplication is a special kind that always stays within one byte. Changing one byte of the column changes all four outputs.", "Together with the row slide, this makes changes spread across the whole square."] },
        { title: "Mix in a fresh round key", quick: "Same as step 2, but with a new key derived from the original.", math: [`${hex(mix[moved])} ⊕ ${hex(t1[5].key![moved])} = ${hex(add[moved])}`],
          detail: ["AES stretches the 16-byte key into 11 round keys. That completes round 1: swap, slide, blend, add key."] },
        { title: "Repeat for 10 rounds", quick: "Press Play to run them. The last round skips the column blend.", math: [`After round ${rounds.value}: ${toHex(t1[n].state)}`, `Ciphertext: ${toHex(cipher)}`],
          detail: ["One round leaves patterns that can be attacked. Ten rounds leave none that anyone can exploit in practice."] },
        { title: "Watch one bit spread", quick: "Two messages differ by a single bit. Highlighted bytes are different.", math: [`After round ${rounds.value}: ${differs.filter(Boolean).length} of 16 bytes differ`],
          detail: ["Set the rounds to 0, 1 and 2. One byte differs, then four, then normally all sixteen. This is called the avalanche effect, and it stops an attacker from working towards the key bit by bit."] },
        { title: "Decrypt in reverse", quick: "Run the opposite moves in the opposite order, with the same round keys.", math: ["Each round: add key, un-blend, un-slide, un-swap", "Step 11 removes the very first key", `Now: ${toHex(undone)}`],
          detail: ["The steps are all public. The key is the only secret, and without it there is no known way in short of trying keys. At a trillion guesses a second, trying them all would take about 10 billion billion years."] },
      ];
    });
  },
};
