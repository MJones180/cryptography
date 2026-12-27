import { aesTrace } from "./crypto/aes";
import { primitiveRoot } from "./crypto/dh";
import { encode, locateError } from "./crypto/hamming";
import { lamportSecrets } from "./crypto/lamport";
import { combine, lwe, lweDecrypt, lweEncrypt, reduceBasis, type Basis, type Vec } from "./crypto/lattice";
import { addMod, type FiniteCurve, type MaybePoint } from "./crypto/ecc";
import { modPow } from "./crypto/math";
import { rsaKey } from "./crypto/rsa";
import { sha256, toHex, utf8 } from "./crypto/sha256";
import { hue, mix, YELLOW } from "./paint";
import { bars, scene } from "./scene";
import { dial, envelopes, pots } from "./simple";
import { glyph } from "./story";
import { bothLabels, dot, el, line, plainSlider, rich, svg } from "./ui";

/** A hands-on extra shown under an algorithm's walkthrough. `signal` aborts when the page changes. */
export interface Play { title: string; intro: string; /** Shown at the advanced level only. */ advanced?: boolean; mount(box: HTMLElement, signal: AbortSignal): void }

const rand = (n: number) => {
  const buf = new Uint32Array(1);
  return Math.floor((crypto.getRandomValues(buf)[0] / 2 ** 32) * n);
};
const isPrime = (n: number) => {
  if (n < 4) return n > 1;
  if (n % 2 === 0) return false;
  for (let f = 3; f * f <= n; f += 2) if (n % f === 0) return false;
  return true;
};
const randomPrime = (digits: number) => {
  const low = 10 ** (digits - 1);
  let n = low + rand(9 * low);
  while (!isPrime(n)) n = n + 1 < 10 * low ? n + 1 : low;
  return n;
};
const num = (n: number) => n.toLocaleString("en-US");
const ms = (t: number) => (t < 1 ? "under 1 ms" : `${Math.round(t)} ms`);

function input(box: HTMLElement, label: string, value: string, maxLength: number, onInput: () => void): HTMLInputElement {
  const wrap = el("div", "field");
  const lab = el("label", "", label) as HTMLLabelElement;
  const node = document.createElement("input");
  node.id = lab.htmlFor = `play-${label.toLowerCase().replace(/\W+/g, "-")}`;
  Object.assign(node, { value, maxLength, spellcheck: false, autocomplete: "off" });
  node.addEventListener("input", onInput);
  bothLabels(lab, label);
  wrap.append(lab, node);
  box.append(wrap);
  return node;
}
const button = (label: string, onClick: () => void) => {
  const b = el("button", "button", label) as HTMLButtonElement;
  b.addEventListener("click", onClick);
  return b;
};

/** The row of controls above a picture. */
const form = (box: HTMLElement): HTMLElement => {
  const row = el("div", "controls");
  box.append(row);
  return row;
};
/** The sentence under a picture that says what happened. */
const verdictLine = (): HTMLElement => {
  const p = el("p", "verdict");
  p.setAttribute("role", "status");
  return p;
};

/** A search the computer runs live. One bar for each size tried, so the growth is easy to see. */
function race(box: HTMLElement, o: { label: string; min: number; max: number; value: number; /** Digits between the easier runs shown first. */ gap: number; go: string; run: (digits: number) => { found: string; note: string; tries: number; most: number; time: number } }) {
  const row = form(box);
  const size = plainSlider(row, o.label, o.min, o.max, o.value, () => {});
  const past = new Map<number, { tries: number; most: number; time: number }>();
  const out = el("div");
  const run = () => {
    const digits = size.valueAsNumber;
    const { found, note, ...result } = o.run(digits);
    past.set(digits, result);
    const widest = Math.max(...[...past.values()].map((p) => p.most));
    const big = el("div", "answer");
    big.append(el("b", "", found), rich("span", "adv", note), el("span", "plain", "Found by trying one number after another"));
    const list = el("div", "bars hunt");
    for (const [d, p] of [...past].sort(([x], [y]) => x - y)) {
      const row = el("div");
      const [track, done] = [el("i"), el("i")];
      track.style.width = `${(p.most / widest) * 100}%`;
      done.style.width = `${(p.tries / p.most) * 100}%`;
      track.append(done);
      row.append(el("b", "", `${d} digits`), el("span", "", `try ${num(p.tries)} of ${num(p.most)}, ${ms(p.time)}`), track);
      list.append(row);
    }
    out.replaceChildren(big, list, el("p", "seeing", "The whole bar is every possible try. The bright part is how far the search got before it found the answer."));
  };
  row.append(button(o.go, run));
  box.append(out);
  // Two easier runs first, so that the growth shows from the start.
  for (const d of [o.value - 2 * o.gap, o.value - o.gap]) if (d >= o.min) past.set(d, o.run(d));
  run();
}

const A = [[14, 83, 5, 61], [72, 9, 44, 30], [21, 56, 90, 3], [67, 38, 12, 79], [8, 95, 27, 50], [41, 19, 63, 88]];
const S = [23, 7, 58, 91];

export const PLAY: Record<string, Play[]> = {
  rsa: [
    {
      title: "Send a word",
      intro: "Computers store letters as numbers (a = 97, b = 98 …). Each one is encrypted with the public key n = 187, e = 3. The private key d = 107 brings it back.",
      mount(box) {
        const key = rsaKey(11, 17);
        const word = input(form(box), "Bob's word", "banana", 8, () => draw());
        const out = el("div", "spell");
        const sums = el("p", "adv sums");
        const note = verdictLine();
        box.append(out, sums, note);
        const draw = () => {
          const letters = [...word.value.toLowerCase()].filter((c) => c >= "a" && c <= "z");
          const locked = letters.map((c) => modPow(c.charCodeAt(0), key.e, key.n));
          const row = (art: string, name: string, role: string, cells: (string | number)[]) => {
            const disc = el("div", "disc");
            disc.append(glyph(art));
            const line = el("div", role);
            line.append(...cells.map((c) => el("span", "", String(c))));
            out.append(disc, el("b", "", name), line);
          };
          out.replaceChildren();
          out.style.setProperty("--n", String(Math.max(letters.length, 4)));
          row("person", "Bob types", "", letters);
          row("spy", "A spy sees", "public", locked);
          row("person", "Alice reads", "result", locked.map((c) => String.fromCharCode(modPow(c, key.d, key.n))));
          const m = letters[0]?.charCodeAt(0);
          sums.replaceChildren(...(m ? rich("span", "", `First letter: ${letters[0]} is ${m}. Locking: ${m}^${key.e} mod ${key.n} = ${locked[0]}. Unlocking: ${locked[0]}^${key.d} mod ${key.n} = ${m}.`).childNodes : []));
          note.textContent = new Set(letters).size < letters.length
            ? "Repeated letters give repeated numbers. A spy could use that, so real RSA mixes in random padding."
            : "Try a word with repeated letters and look for the weakness.";
        };
        draw();
      },
    },
    {
      title: "Sign a message, then tamper with it",
      intro: "RSA also proves who wrote something. Alice applies her private key to the message's fingerprint, which is a shortened SHA-256 hash. Anyone can apply her public key to the signature and compare. Change what arrives and watch the check fail.",
      mount(box) {
        const key = rsaKey(2003, 2011);
        const row = form(box);
        const signed = input(row, "Message Alice signs", "Pay Bob $10", 20, () => ((arrived.value = signed.value), draw()));
        const arrived = input(row, "Message that arrives", "Pay Bob $10", 20, () => draw());
        const out = el("div");
        const verdict = verdictLine();
        box.append(out, verdict);
        const print = (s: string) => parseInt(toHex(sha256(utf8(s))).slice(0, 8), 16) % key.n;
        const draw = () => {
          const h = print(signed.value);
          const sig = modPow(h, key.d, key.n);
          const got = print(arrived.value);
          const ok = modPow(sig, key.e, key.n) === got;
          out.replaceChildren(scene(
            [
              { art: "person", name: "Alice", says: [`Signs “${signed.value}”`, { adv: `fingerprint h = ${num(h)}` }, { adv: `signature = h^d mod n = ${num(sig)}` }], badge: { art: "key" } },
              { art: "person", name: "Bob", says: [ok ? "The signature fits" : "The signature doesn't fit", { adv: `signature^e mod n = ${num(h)}` }, { adv: `fingerprint of what arrived = ${num(got)}` }], badge: { art: ok ? "yes" : "no", bad: !ok } },
            ],
            [{ text: arrived.value || "(nothing)", art: "letter", role: ok ? "result" : "secret" }],
          ));
          verdict.textContent = ok ? "✓ Alice signed exactly this message." : "✗ This is not the message Alice signed.";
        };
        draw();
      },
    },
    {
      title: "Try to crack it",
      intro: "Make a random n and let your computer hunt for its primes by trying every odd number. Each 2 extra digits makes the hunt about 10 times longer.",
      mount(box) {
        race(box, {
          label: "Digits in n (about)", gap: 2, min: 4, max: 14, value: 8, go: "Make a key and crack it",
          run: (digits) => {
            const [p, q] = [randomPrime(Math.floor(digits / 2)), randomPrime(Math.ceil(digits / 2))];
            const n = p * q;
            const start = performance.now();
            let tries = 1;
            let f = n % 2 === 0 ? 2 : 3;
            while (n % f !== 0) {
              f += 2;
              tries++;
            }
            return { found: `${num(n)} = ${num(f)} × ${num(n / f)}`, note: "The two secret primes, found by trying them all", tries, most: Math.max(tries, Math.floor((Math.sqrt(n) + 1) / 2)), time: performance.now() - start };
          },
        });
        box.append(rich("p", "", "At a billion tries a second, a 617-digit number would take roughly 10^291 years this way. Smarter methods exist, but none come close to managing it."));
      },
    },
    {
      title: "Change a locked message",
      advanced: true,
      intro: "Textbook RSA is multiplicative: Enc(m) · Enc(k) = Enc(m · k). Bob sends an encrypted bid. Mallory multiplies it by k without decrypting anything, using only the public key.",
      mount(box) {
        const { n, e, d } = rsaKey(101, 113);
        const row = form(box);
        const bid = plainSlider(row, "Bob's bid m", 2, 100, 50, () => draw(), (v) => `$${v}`);
        const k = plainSlider(row, "Mallory's factor k", 2, 20, 10, () => draw(), (v) => `×${v}`);
        const out = el("div");
        const note = verdictLine();
        box.append(out, note, rich("p", "", `Here n = ${n} and e = ${e}. OAEP padding stops this: a changed ciphertext no longer decrypts to valid padding, so it is rejected. Random padding also makes two encryptions of the same bid look different.`));
        const draw = () => {
          const [m, f] = [bid.valueAsNumber, k.valueAsNumber];
          const c = modPow(m, e, n);
          const forged = (c * modPow(f, e, n)) % n;
          out.replaceChildren(scene(
            [
              { art: "person", name: "Bob", says: [`Bids $${m}`, { adv: `${m}^${e} mod ${n} = ${c}` }] },
              { art: "spy", name: "Mallory", says: [`Multiplies by ${f}^${e}`.replace("^3", "³"), { adv: `${c} × ${f}^${e} mod ${n} = ${forged}` }], badge: { art: "swap", bad: true } },
              { art: "person", name: "Alice", says: [`Reads $${modPow(forged, d, n)}`, { adv: `${forged}^${d} mod ${n} = ${modPow(forged, d, n)}` }], badge: { art: "key" } },
            ],
            [{ text: String(c), art: "shut", role: "public" }, { text: String(forged), art: "shut", role: "secret" }],
          ));
          note.textContent = `✗ Bob bid $${m}. Alice reads $${modPow(forged, d, n)}, and nothing looks wrong.`;
        };
        draw();
      },
    },
  ],
  "diffie-hellman": [
    {
      title: "The same idea with paint",
      advanced: true,
      intro: "Mixing paint is easy and unmixing it isn't. Alice and Bob each stir a secret color into the same public yellow, swap the results, then stir in their own secret again.",
      mount(box) {
        const row = form(box);
        const a = plainSlider(row, "Alice's secret color", 0, 359, 350, () => draw(), () => "");
        const b = plainSlider(row, "Bob's secret color", 0, 359, 205, () => draw(), () => "");
        const out = el("div");
        box.append(out, el("p", "verdict", "✓ Alice and Bob end up with the same color. The spy's mix has too much yellow in it."), rich("p", "", "Real Diffie–Hellman uses powers of numbers where this uses paint. Either way, the order you mix in doesn't matter, and that is why both sides end up with the same thing."));
        const draw = () => {
          const [sa, sb] = [hue(a.valueAsNumber), hue(b.valueAsNumber)];
          const [ma, mb] = [mix([YELLOW, 1], [sa, 1]), mix([YELLOW, 1], [sb, 1])];
          out.replaceChildren(pots(
            [["her secret", sa], ["Bob's mix + her secret", mix([mb, 2], [sa, 1])]],
            [["Alice's mix", ma], ["Bob's mix", mb], ["the spy's best try", mix([ma, 1], [mb, 1])]],
            [["his secret", sb], ["Alice's mix + his secret", mix([ma, 2], [sb, 1])]],
          ));
        };
        draw();
      },
    },
    {
      title: "Sit in the middle",
      intro: "Diffie–Hellman hides the key from someone who only listens. But what if Mallory controls the network and swaps in her own values? Alice and Bob each end up sharing a key with her. Everyone here uses p = 101 and g = 2.",
      mount(box) {
        const [p, g, a, b, m] = [101, 2, 17, 72, 33];
        const row = form(box);
        const sent = input(row, "Alice's message", "Meet at noon", 20, () => draw());
        const changed = input(row, "What Mallory passes on", "Meet at midnight", 20, () => draw());
        const wrap = el("div", "field check");
        const signed = document.createElement("input");
        const label = el("label", "", "Alice and Bob sign their values") as HTMLLabelElement;
        signed.type = "checkbox";
        signed.id = label.htmlFor = "play-signed";
        signed.addEventListener("change", () => draw());
        wrap.append(signed, label);
        row.append(wrap);
        const out = el("div");
        const verdict = verdictLine();
        box.append(out, verdict);
        const [A, B, M] = [a, b, m].map((x) => modPow(g, x, p));
        const draw = () => {
          const safe = signed.checked;
          out.replaceChildren(scene(
            [
              { art: "person", name: "Alice", says: safe ? ["Bob's signature is missing, so she stops"] : ["Thinks she's talking to Bob", { adv: `gets ${M}, not ${B}` }, { adv: `key = ${modPow(M, a, p)}` }], badge: { art: safe ? "yes" : "key" } },
              { art: "spy", name: "Mallory", says: safe ? ["Can't sign as Alice or Bob"] : ["Reads and changes everything", { adv: `key with Alice = ${modPow(A, m, p)}` }, { adv: `key with Bob = ${modPow(B, m, p)}` }], badge: { art: safe ? "no" : "key", bad: true } },
              { art: "person", name: "Bob", says: safe ? ["Alice's signature is missing, so he stops"] : ["Thinks he's talking to Alice", { adv: `gets ${M}, not ${A}` }, { adv: `key = ${modPow(M, b, p)}` }], badge: { art: safe ? "yes" : "key" } },
            ],
            safe ? [{ text: "no signature", art: "no", role: "", dir: "left" }, { text: "no signature", art: "no", role: "" }]
              : [{ text: sent.value || "(nothing)", role: "public" }, { text: changed.value || "(nothing)", role: "secret" }],
          ));
          verdict.textContent = safe
            ? "✓ The attack fails. This is why websites have certificates: the signature proves who sent the value."
            : "✗ Neither side can tell that Mallory is there.";
        };
        draw();
      },
    },
    {
      title: "Be the spy",
      intro: "You see p, g and Alice's public value A. Find her secret by trying every possibility in turn.",
      mount(box) {
        race(box, {
          label: "Digits in p", gap: 1, min: 2, max: 7, value: 4, go: "New secret, then crack it",
          run: (digits) => {
            const p = randomPrime(digits);
            const g = primitiveRoot(p);
            const pub = modPow(g, 1 + rand(p - 2), p);
            const start = performance.now();
            let [x, v] = [1, g % p];
            while (v !== pub) {
              v = (v * g) % p;
              x++;
            }
            return { found: `Alice's secret is ${num(x)}`, note: `p = ${num(p)}, g = ${g}, A = ${num(pub)}`, tries: x, most: p - 1, time: performance.now() - start };
          },
        });
        box.append(rich("p", "", "Each extra digit makes the search about 10 times longer. Real primes for this have 617 digits or more."));
      },
    },
  ],
  "elliptic-curves": [
    {
      title: "Alice's shortcut",
      intro: "If a spy would have to count every jump, how does Alice make so many? She doubles. Doubling a point takes one step, so she reaches 2G, 4G, 8G and so on quickly, then adds up the ones she needs.",
      mount(box) {
        const curve: FiniteCurve = { a: 1, b: 4, p: 97 };
        const pick = plainSlider(form(box), "Private key k", 2, 1023, 777, () => draw());
        const chain = el("div", "chain");
        const sum = el("p", "verdict");
        const out = el("div");
        box.append(chain, sum, out, rich("p", "", "Real private keys have 256 bits. Alice needs fewer than 512 steps. The best known method for a spy takes about 2^128 steps."));
        const draw = () => {
          const k = pick.valueAsNumber;
          const used: number[] = [];
          let [P, total]: [MaybePoint, MaybePoint] = [{ x: 0, y: 2 }, null];
          chain.replaceChildren();
          for (let bit = 1; bit <= k; bit *= 2) {
            const on = Math.floor(k / bit) % 2 === 1;
            if (on) {
              used.push(bit);
              total = addMod(total, P, curve);
            }
            const cell = el("div", on ? "on" : "");
            cell.append(el("b", "adv", bit === 1 ? "G" : `${bit}G`), el("b", "plain", num(bit)), el("span", "adv", P ? `(${P.x}, ${P.y})` : "zero"));
            chain.append(cell);
            P = addMod(P, P, curve);
          }
          const steps = chain.children.length - 1 + used.length - 1;
          sum.replaceChildren(el("span", "plain", `${num(k)} jumps = ${used.map(num).join(" + ")}`), el("span", "adv", `${k}G = ${used.map((u) => (u === 1 ? "G" : `${u}G`)).join(" + ")} = ${total ? `(${total.x}, ${total.y})` : "zero"}`));
          out.replaceChildren(bars([["Alice, doubling and adding", steps], ["Spy, one jump at a time", k - 1]].map(([name, n]) => ({ name: String(name), amount: `${num(+n)} ${n === 1 ? "step" : "steps"}`, share: +n / 1022 }))));
        };
        draw();
      },
    },
    {
      title: "Compare key sizes",
      intro: "Pick a strength and see how large each public key must be to reach it.",
      mount(box) {
        const LEVELS = [[112, 2048, 224], [128, 3072, 256], [192, 7680, 384], [256, 15360, 521]];
        const out = el("div");
        const pick = plainSlider(form(box), "Strength", 0, 3, 1, () => draw(), (v) => `${LEVELS[v][0]}-bit`);
        const note = verdictLine();
        box.append(out, note);
        const draw = () => {
          const [, big, small] = LEVELS[pick.valueAsNumber];
          out.replaceChildren(bars([["RSA or classic Diffie–Hellman", big], ["Elliptic curve", small]].map(([name, bits]) => ({ name: String(name), amount: `${num(+bits)} bits`, share: +bits / 15360 }))));
          note.textContent = `The RSA key is ${Math.round(big / small)} times larger. The gap widens as you ask for more strength.`;
        };
        draw();
        box.append(rich("p", "source", "Equivalent sizes from NIST SP 800‑57. 256-bit strength needs a curve of at least 512 bits, and the standard one, P‑521, has 521. A typical website uses 128-bit strength."));
      },
    },
  ],
  aes: [
    {
      title: "Why the mode matters",
      intro: "AES encrypts 16 bytes at a time. Encrypt a picture one block at a time with nothing linking the blocks, and its outline shows through. Counter mode mixes in a running count so that equal blocks look different.",
      mount(box) {
        const N = 128;
        const src = document.createElement("canvas");
        src.width = src.height = N;
        const c = src.getContext("2d", { willReadFrequently: true })!;
        const key = input(form(box), "Picture key", "sixteen-byte key", 16, () => draw());
        const row = el("div", "modes");
        box.append(row);
        // A padlock, drawn in flat greys so that many blocks are identical.
        c.fillStyle = "#eee";
        c.fillRect(0, 0, N, N);
        c.strokeStyle = "#555";
        c.lineWidth = 12;
        c.beginPath();
        c.arc(64, 50, 24, Math.PI, 0);
        c.lineTo(88, 66);
        c.moveTo(40, 50);
        c.lineTo(40, 66);
        c.stroke();
        c.fillStyle = "#333";
        c.fillRect(24, 62, 80, 52);
        c.fillStyle = "#eee";
        c.fillRect(56, 76, 16, 24);
        const rgba = c.getImageData(0, 0, N, N).data;
        const grey = Uint8Array.from({ length: N * N }, (_, i) => (rgba[i * 4] >> 5) << 5);

        const paint = (bytes: Uint8Array, title: string, text: string) => {
          const cv = document.createElement("canvas");
          cv.width = cv.height = N;
          cv.setAttribute("role", "img");
          cv.setAttribute("aria-label", title);
          const img = new ImageData(N, N);
          bytes.forEach((v, i) => img.data.set([v, v, v, 255], i * 4));
          cv.getContext("2d")!.putImageData(img, 0, 0);
          const fig = el("figure");
          fig.append(cv, el("figcaption", "", title), rich("p", "", text));
          return fig;
        };
        const draw = () => {
          const k = new Uint8Array(16);
          k.set(utf8(key.value).slice(0, 16));
          const cache = new Map<string, number[]>();
          const enc = (block: Uint8Array) => {
            const id = block.join();
            if (!cache.has(id)) cache.set(id, aesTrace(block, k).at(-1)!.state);
            return cache.get(id)!;
          };
          const [ecb, ctr] = [new Uint8Array(N * N), new Uint8Array(N * N)];
          for (let i = 0; i < N * N; i += 16) {
            const block = grey.slice(i, i + 16);
            ecb.set(enc(block), i);
            const count = new Uint8Array(16);
            new DataView(count.buffer).setUint32(12, i / 16);
            ctr.set(enc(count).map((v, j) => v ^ block[j]), i);
          }
          row.replaceChildren(
            paint(grey, "Original", "A flat drawing with many identical blocks."),
            paint(ecb, "Separate blocks (ECB)", "Encrypted, but you can still tell what it is. Never use this."),
            paint(ctr, "Counter mode (CTR)", "Looks like noise. GCM is this plus a tamper check."),
          );
        };
        draw();
      },
    },
  ],
  "sha-256": [
    {
      title: "Watch one change spread",
      intro: "Each row is one round, from the start at the top to round 64 at the bottom. Across are the 256 bits being mixed. A green bit is different between the two inputs.",
      mount(box) {
        const row = form(box);
        const a = input(row, "First text", "Hello, world", 50, () => draw());
        const b = input(row, "Second text", "Hello, World", 50, () => draw());
        const at = plainSlider(row, "Round to inspect", 0, 64, 12, () => mark());
        const note = el("p", "verdict");
        const heat = el("div", "heat");
        const cv = document.createElement("canvas");
        cv.width = 256;
        cv.height = 65;
        cv.setAttribute("role", "img");
        cv.setAttribute("aria-label", "Bits that differ between the two inputs after each round");
        const cursor = el("i");
        const plot = el("div", "plot");
        plot.append(cv, cursor);
        const axis = el("div", "axis-labels");
        axis.append(...[0, 16, 32, 48, 64].map((r) => el("span", "", `Round ${r}`)));
        heat.append(axis, plot);
        box.append(heat, note);
        let counts: number[] = [];
        const mark = () => {
          const r = at.valueAsNumber;
          cursor.style.top = `${((r + 0.5) / 65) * 100}%`;
          note.textContent = `After round ${r}: ${counts[r]} of 256 bits differ (${Math.round((counts[r] / 256) * 100)}%)`;
        };
        const draw = () => {
          // One block is enough to see the effect, so compare the first block of each.
          const rounds = (s: string) => {
            const out: number[][] = [];
            sha256(utf8(s).slice(0, 55), 64, (regs) => out.push(regs));
            return out;
          };
          const [ra, rb] = [rounds(a.value), rounds(b.value)];
          const img = new ImageData(256, 65);
          counts = ra.map((regs, r) => {
            let n = 0;
            for (let i = 0; i < 256; i++) {
              const on = ((regs[i >> 5] ^ rb[r][i >> 5]) >>> (31 - (i & 31))) & 1;
              n += on;
              img.data.set(on ? [67, 170, 139, 255] : [29, 78, 137, 255], (r * 256 + i) * 4);
            }
            return n;
          });
          cv.getContext("2d")!.putImageData(img, 0, 0);
          mark();
        };
        draw();
        box.append(rich("p", "", "The top stays blue until the changed letter is used. A few rounds later about half the bits differ, and it stays that way to the end."));
      },
    },
    {
      title: "Mine a block",
      intro: "Bitcoin miners look for a number that, added to their data, gives a hash starting with zeros. Hashes can't be steered, so the only way is to keep guessing. This is a simplified version: Bitcoin hashes twice and needs far more zeros.",
      mount(box, signal) {
        const row = form(box);
        const data = input(row, "Block data", "Alice pays Bob 5 coins", 40, () => {});
        const zeros = plainSlider(row, "Leading zeros wanted", 1, 5, 3, () => {});
        const out = el("div", "readout");
        let run = 0;
        const go = button("Start mining", () => {
          const id = ++run;
          const [text, goal] = [data.value, "0".repeat(zeros.valueAsNumber)];
          const start = performance.now();
          let n = 0;
          // Work in short bursts so the page stays responsive.
          const burst = () => {
            if (signal.aborted || id !== run) return;
            const until = performance.now() + 12;
            let hash = "";
            do hash = toHex(sha256(utf8(`${text} ${n++}`)));
            while (!hash.startsWith(goal) && performance.now() < until);
            const done = hash.startsWith(goal);
            const zerosFound = hash.match(/^0*/)![0].length;
            const digest = el("p", "digest");
            digest.append(el("b", "", hash.slice(0, zerosFound)), hash.slice(zerosFound));
            out.replaceChildren(
              el("p", "found", done ? `✓ Found it: the number is ${num(n - 1)}` : `Trying ${num(n)} …`), digest,
              el("p", "verdict", done ? `${num(n)} guesses in ${ms(performance.now() - start)}. On average it takes ${num(16 ** goal.length)}.` : ""),
            );
            if (!done) setTimeout(burst);
          };
          burst();
        });
        row.append(go);
        box.append(out);
        go.click();
        box.append(rich("p", "", "Each extra zero makes it 16 times harder, but anyone can check the answer with a single hash."));
      },
    },
  ],
  lattices: [
    {
      title: "Repair a bad basis",
      advanced: true,
      intro: "In two dimensions the bad basis can be fixed. Lagrange–Gauss reduction subtracts the nearest whole multiple of the shorter vector from the longer one, and repeats until nothing changes. The view zooms in as the vectors shrink.",
      mount(box, signal) {
        const good: Basis = [[4, 1], [-1, 3]];
        const starts: Record<string, Basis> = {
          "Bad": [combine(good, 3, 2), combine(good, 4, 3)],
          "Worse": [combine(good, 5, 3), combine(good, 8, 5)],
        };
        const wrap = el("div", "field");
        const lab = el("label", "", "Starting basis") as HTMLLabelElement;
        const pick = document.createElement("select");
        pick.id = lab.htmlFor = "play-basis";
        for (const name of Object.keys(starts)) pick.add(new Option(name));
        wrap.append(lab, pick);
        const view = el("div", "reduce");
        const next = button("Subtract", () => {
          at = at + 1 < reduceBasis(starts[pick.value]).length ? at + 1 : 0;
          draw();
        });
        const out = el("p", "sums");
        const note = verdictLine();
        let at = 0;
        pick.addEventListener("change", () => {
          at = 0;
          draw();
        });
        const row = form(box);
        row.append(wrap, next);
        box.append(view, out, note, rich("p", "", "The defect is |u|·|v| / |det B|, which is 1 for perpendicular vectors. In dimension 2 this always finds a shortest vector, in O(log) steps. LLL extends the idea to n dimensions in polynomial time, but the guarantee weakens to a factor of about 2^(n/2). At the block sizes needed to break ML-KEM, the better BKZ algorithm takes far too long."));
        const draw = () => {
          const w = view.clientWidth;
          if (!w) return;
          const steps = reduceBasis(starts[pick.value]);
          const { basis } = steps[at];
          const size = (v: Vec) => Math.hypot(...v);
          const minus = (t: string) => t.replaceAll("-", "−");
          // Zoom in as the vectors shrink, or the last ones would be specks.
          const reach = Math.max(size(basis[1]) * 1.15, 9);
          const h = Math.min(w, 420);
          const u = h / 2 / reach;
          const X = (x: number) => w / 2 + x * u;
          const Y = (y: number) => h / 2 - y * u;
          let s = "";
          for (let i = -60; i <= 60; i++) for (let j = -60; j <= 60; j++) {
            const [x, y] = combine(good, i, j);
            if (Math.abs(x) * u < w / 2 - 3 && Math.abs(y) * u < h / 2 - 3) s += dot(X(x), Y(y), 3, "node");
          }
          const done = at === steps.length - 1;
          for (const v of basis) s += line(X(0), Y(0), X(v[0]), Y(v[1]), `stroke ${done ? "secret" : "public"} arrow tip`);
          view.innerHTML = svg(w, h, `Basis (${basis[0].join(", ")}) and (${basis[1].join(", ")})`, s);
          const [a, b] = basis;
          out.textContent = minus(`${at ? `Subtracted ${steps[at].times}×. ` : ""}u = (${a.join(", ")}), v = (${b.join(", ")}), defect ${((size(a) * size(b)) / 13).toFixed(2)}`);
          next.textContent = done ? "Start over" : "Subtract";
          note.textContent = done ? `✓ Reduced in ${at} steps. These are the shortest possible vectors.` : "The vectors are long and nearly parallel. Subtract to shorten one.";
        };
        addEventListener("resize", draw, { signal });
        addEventListener("levelchange", draw, { signal });
        requestAnimationFrame(draw);
      },
    },
    {
      title: "Send a letter",
      intro: "A letter is 8 bits, so it is sent as 8 separate encryptions, each using a random choice of rows. Turn up the errors to find where decryption starts to fail.",
      mount(box) {
        const row = form(box);
        const letter = input(row, "Letter", "K", 1, () => draw());
        const size = plainSlider(row, "Size of the errors", 0, 12, 1, () => draw());
        row.append(button("Send it again", () => draw()));
        const out = el("div", "answers");
        const note = verdictLine();
        box.append(out, note);
        const draw = () => {
          const code = Math.min((letter.value || " ").charCodeAt(0), 255);
          const b = lwe(A, S, [1, -1, 2, 0, -2, 1].map((v) => v * size.valueAsNumber), 97);
          let back = 0;
          out.replaceChildren(...Array.from({ length: 8 }, (_, i) => {
            const bit = (code >> (7 - i)) & 1;
            const mask = 1 + rand(63);
            const { u, v } = lweEncrypt(A, b, [0, 1, 2, 3, 4, 5].filter((r) => (mask >> r) & 1), bit, 97);
            const dec = lweDecrypt(u, v, S, 97);
            back = back * 2 + dec.bit;
            const right = dec.bit === bit;
            const fig = el("figure", right ? "" : "wrong");
            fig.innerHTML = dial(dec.left, 97);
            fig.dataset.tip = `Sent ${bit} as u = (${u.join(", ")}), v = ${v}. After subtracting: ${dec.left}`;
            const cap = el("figcaption");
            cap.append(el("span", "plain", dec.bit ? "yes" : "no"), el("span", "adv", String(dec.bit)), right ? " ✓" : " ✗");
            fig.append(cap);
            return fig;
          }));
          note.textContent = back === code
            ? `✓ “${String.fromCharCode(back)}” arrived correctly.`
            : "✗ Garbled: some hands were pushed into the wrong half.";
        };
        draw();
        box.append(rich("p", "", "Real settings are chosen carefully: errors large enough to stop an attacker, but small enough that ML-KEM fails less than once in 2^138 tries."));
      },
    },
  ],
  "hash-signatures": [
    {
      title: "Forge a signature",
      intro: "Someone signed two different messages with the same one-time key. Choose them, and see what else you can now sign without knowing the rest of the key.",
      mount(box) {
        const secrets = lamportSecrets(4);
        const show = (v: number) => v.toString(2).padStart(4, "0");
        const row = form(box);
        const one = plainSlider(row, "First message", 0, 15, 11, () => draw(), show);
        const two = plainSlider(row, "Second message", 0, 15, 6, () => draw(), show);
        const out = el("div");
        box.append(out);
        const draw = () => {
          const [a, b] = [show(one.valueAsNumber), show(two.valueAsNumber)];
          const forged = Array.from({ length: 16 }, (_, v) => show(v)).filter((m) => m !== a && m !== b && [...m].every((c, i) => c === a[i] || c === b[i]));
          const chips = el("div", "chips");
          chips.append(...forged.map((m) => el("span", "", m)));
          const known = [0, 1, 2, 3].reduce((n, i) => n + (a[i] === b[i] ? 1 : 2), 0);
          out.replaceChildren(
            envelopes([1, 0].map((v) => [v ? "yes (1)" : "no (0)", [0, 1, 2, 3].map((i) => ({ open: +a[i] === v || +b[i] === v }))])),
            el("p", "verdict", a === b ? "Same message twice: nothing new was revealed." : `${known} of 8 secrets are now public. You can forge ${forged.length} new ${forged.length === 1 ? "message" : "messages"}${forged.length ? ":" : "."}`),
            chips,
          );
          if (forged.length) {
            const m = forged[0];
            out.append(el("p", "adv sums", `For example, ${m} is signed by revealing ${[...m].map((c, i) => toHex(secrets[i][+c].slice(0, 2))).join(", ")}, all of which you have seen.`));
          }
        };
        draw();
      },
    },
  ],
  codes: [
    {
      title: "Send text over a noisy line",
      intro: "The same message is sent twice: once as it is, and once with the 7-bit code. Turn up the noise and compare what arrives.",
      mount(box) {
        const row = form(box);
        const msg = input(row, "Text to send", "Meet me at the station at noon", 40, () => draw());
        const noise = plainSlider(row, "Chance that each bit flips", 0, 15, 3, () => draw(), (v) => `${v}%`);
        const out = el("div", "arrivals");
        row.append(button("Send again", () => draw()));
        box.append(out);
        const noisy = (bits: number[]) => bits.map((b) => (rand(100) < noise.valueAsNumber ? b ^ 1 : b));
        const draw = () => {
          const codesOf = [...msg.value].map((c) => Math.min(c.charCodeAt(0), 126));
          const halves = codesOf.flatMap((c) => [c >> 4, c & 15]).map((v) => [8, 4, 2, 1].map((m) => (v & m ? 1 : 0)));
          const value = (b: number[]) => b[0] * 8 + b[1] * 4 + b[2] * 2 + b[3];
          const text = (parts: number[][]) => Array.from({ length: parts.length / 2 }, (_, i) => {
            const c = value(parts[2 * i]) * 16 + value(parts[2 * i + 1]);
            return c >= 32 && c < 127 ? String.fromCharCode(c) : "▯";
          }).join("");
          const bare = text(halves.map(noisy));
          const fixed = text(halves.map((h) => {
            const got = noisy(encode(h));
            const at = locateError(got);
            return got.map((b, i) => (i === at ? b ^ 1 : b));
          }));
          const got = (name: string, t: string) => {
            const card = el("div", "arrived");
            const text = el("p");
            let wrong = 0;
            [...t].forEach((c, i) => {
              const bad = c.charCodeAt(0) !== codesOf[i];
              if (bad) wrong++;
              text.append(bad ? el("mark", "", c) : c);
            });
            card.append(el("h4", "", name), text, el("span", "", wrong ? `✗ ${wrong} of ${codesOf.length} characters wrong` : "✓ Arrived perfectly"));
            return card;
          };
          out.replaceChildren(got("Without repair", bare), got("With repair", fixed));
        };
        draw();
        box.append(rich("p", "", "Letters travel in groups of seven bits, and this small code can repair one flipped bit in each group. At high noise, two or more often flip."));
      },
    },
  ],
};
