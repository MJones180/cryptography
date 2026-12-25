import { aesTrace } from "./crypto/aes";
import { primitiveRoot } from "./crypto/dh";
import { encode, locateError } from "./crypto/hamming";
import { lamportSecrets } from "./crypto/lamport";
import { combine, lwe, lweDecrypt, lweEncrypt, reduceBasis, type Basis, type Vec } from "./crypto/lattice";
import { addMod, type FiniteCurve, type MaybePoint } from "./crypto/ecc";
import { modPow } from "./crypto/math";
import { rsaKey } from "./crypto/rsa";
import { sha256, toHex, utf8 } from "./crypto/sha256";
import { hex, hue, mix, YELLOW } from "./paint";
import { dot, el, line, plainSlider, rich, svg, table } from "./ui";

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
  wrap.append(lab, node);
  box.append(wrap);
  return node;
}
const button = (label: string, onClick: () => void) => {
  const b = el("button", "button", label) as HTMLButtonElement;
  b.addEventListener("click", onClick);
  return b;
};

/** A slider, a run button and a table that keeps every attempt so they can be compared. */
function race(box: HTMLElement, o: { label: string; min: number; max: number; value: number; go: string; head: string[]; run: (size: number) => string[]; format?: (v: number) => string }) {
  const size = plainSlider(box, o.label, o.min, o.max, o.value, () => {}, o.format);
  const rows: string[][] = [];
  const out = el("div");
  const run = () => {
    rows.unshift(o.run(size.valueAsNumber));
    out.replaceChildren(table("", rows.slice(0, 6), o.head));
  };
  box.append(button(o.go, run), out);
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
        const word = input(box, "Word", "banana", 12, () => draw());
        const out = el("div");
        const note = el("p");
        box.append(out, note);
        const draw = () => {
          const letters = [...word.value.toLowerCase()].filter((c) => c >= "a" && c <= "z");
          const locked = (c: string) => modPow(c.charCodeAt(0), key.e, key.n);
          const easy = table("plain", letters.map((c) => [c, String(locked(c)), String.fromCharCode(modPow(locked(c), key.d, key.n))]), ["You type", "Locked", "Unlocked"]);
          out.replaceChildren(easy, table("adv", letters.map((c) => {
            const m = c.charCodeAt(0);
            const enc = modPow(m, key.e, key.n);
            const back = modPow(enc, key.d, key.n);
            return [c, String(m), `${m}^${key.e} mod ${key.n} = ${enc}`, `${enc}^${key.d} mod ${key.n} = ${back}`, String.fromCharCode(back)];
          }), ["Letter", "Number", "Encrypted", "Decrypted", "Letter again"]));
          note.textContent = new Set(letters).size < letters.length
            ? "Notice that repeated letters give repeated results. A spy could use that, so real RSA mixes in random padding."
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
        const signed = input(box, "Message Alice signs", "Pay Bob $10", 40, () => ((arrived.value = signed.value), draw()));
        const arrived = input(box, "Message that arrives", "Pay Bob $10", 40, () => draw());
        const sides = el("div", "who two");
        const verdict = el("p", "verdict");
        verdict.setAttribute("role", "status");
        box.append(sides, verdict);
        const print = (s: string) => parseInt(toHex(sha256(utf8(s))).slice(0, 8), 16) % key.n;
        const draw = () => {
          const h = print(signed.value);
          const sig = modPow(h, key.d, key.n);
          const opened = modPow(sig, key.e, key.n);
          const got = print(arrived.value);
          const side = (role: string, title: string, lines: string[]) => {
            const col = el("div", role);
            col.append(el("h4", "", title), ...lines.map((t) => rich("p", t.includes("mod n") ? "adv" : "", t)));
            sides.append(col);
          };
          sides.replaceChildren();
          side("secret", "Alice, with her private key", [`fingerprint = ${num(h)}`, `signature = fingerprint^d mod n`, `signature = ${num(sig)}`]);
          side("public", "Anyone, with her public key", [`opened signature = ${num(opened)}`, `fingerprint of what arrived = ${num(got)}`, `signature^e mod n opens it`]);
          verdict.textContent = opened === got ? "✓ They match. Alice signed exactly this message." : "✗ They don't match. This is not the message Alice signed.";
        };
        draw();
      },
    },
    {
      title: "Try to crack it",
      intro: "Make a random n and let your computer hunt for its primes by trying every odd number. Each 2 extra digits makes the hunt about 10 times longer.",
      mount(box) {
        race(box, {
          label: "Digits in n (about)", min: 4, max: 14, value: 8, go: "Make a key and crack it",
          head: ["n", "Factors found", "Numbers tried", "Time"],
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
            return [num(n), `${num(f)} × ${num(n / f)}`, num(tries), ms(performance.now() - start)];
          },
        });
        box.append(rich("p", "", "At a billion tries a second, a 617-digit n would take roughly 10^291 years this way. Smarter methods exist, but none come close to managing it."));
      },
    },
    {
      title: "Change a locked message",
      advanced: true,
      intro: "Textbook RSA is multiplicative: Enc(m) · Enc(k) = Enc(m · k). Bob sends an encrypted bid. Mallory multiplies it by k without decrypting anything, using only the public key.",
      mount(box) {
        const { n, e, d } = rsaKey(101, 113);
        const bid = plainSlider(box, "Bob's bid m", 2, 100, 50, () => draw(), (v) => `$${v}`);
        const k = plainSlider(box, "Mallory's factor k", 2, 20, 10, () => draw(), (v) => `×${v}`);
        const out = el("div");
        const note = el("p", "verdict");
        box.append(out, note, rich("p", "", `Here n = ${n} and e = ${e}. OAEP padding stops this: a changed ciphertext no longer decrypts to valid padding, so it is rejected. Random padding also makes two encryptions of the same bid look different.`));
        const draw = () => {
          const [m, f] = [bid.valueAsNumber, k.valueAsNumber];
          const c = modPow(m, e, n);
          const forged = (c * modPow(f, e, n)) % n;
          out.replaceChildren(table("", [
            ["Bob encrypts", `${m}^${e} mod ${n}`, String(c)],
            ["Mallory multiplies", `${c} × ${f}^${e} mod ${n}`, String(forged)],
            ["Alice decrypts", `${forged}^${d} mod ${n}`, String(modPow(forged, d, n))],
          ], ["Who", "Calculation", "Result"]));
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
        const a = plainSlider(box, "Alice's secret color", 0, 359, 350, () => draw(), () => "");
        const b = plainSlider(box, "Bob's secret color", 0, 359, 205, () => draw(), () => "");
        const cols = el("div", "who paints");
        const note = el("p", "verdict");
        box.append(cols, note, rich("p", "", "Real Diffie–Hellman uses powers of numbers where this uses paint. Either way, the order you mix in doesn't matter, and that is why both sides end up with the same thing."));
        const draw = () => {
          const [sa, sb] = [hue(a.valueAsNumber), hue(b.valueAsNumber)];
          const [ma, mb] = [mix([YELLOW, 1], [sa, 1]), mix([YELLOW, 1], [sb, 1])];
          const [ka, kb] = [mix([mb, 2], [sa, 1]), mix([ma, 2], [sb, 1])];
          const side = (role: string, title: string, pots: [string, number[]][]) => {
            const col = el("div", role);
            col.append(el("h4", "", title));
            for (const [label, c] of pots) {
              const pot = el("i");
              pot.style.background = hex(c);
              col.append(pot, el("p", "", label));
            }
            cols.append(col);
          };
          cols.replaceChildren();
          side("secret", "Only Alice", [["her secret", sa], ["Bob's mix + her secret", ka]]);
          side("public", "Everyone", [["shared yellow", YELLOW], ["Alice's mix", ma], ["Bob's mix", mb], ["both mixes: the spy's best try", mix([ma, 1], [mb, 1])]]);
          side("secret", "Only Bob", [["his secret", sb], ["Alice's mix + his secret", kb]]);
          note.textContent = hex(ka) === hex(kb) ? "✓ Alice and Bob have the same color. The spy's mix has too much yellow in it." : "The colors differ.";
        };
        draw();
      },
    },
    {
      title: "Sit in the middle",
      intro: "Diffie–Hellman hides the key from someone who only listens. But what if Mallory controls the network and swaps in her own values? Alice and Bob each end up sharing a key with her. Everyone here uses p = 101 and g = 2.",
      mount(box) {
        const [p, g, a, b, m] = [101, 2, 17, 72, 33];
        const sent = input(box, "Alice's message", "Meet at noon", 30, () => draw());
        const changed = input(box, "What Mallory passes on", "Meet at midnight", 30, () => draw());
        const wrap = el("div", "field check");
        const signed = document.createElement("input");
        const label = el("label", "", "Alice and Bob sign their values") as HTMLLabelElement;
        signed.type = "checkbox";
        signed.id = label.htmlFor = "play-signed";
        signed.addEventListener("change", () => draw());
        wrap.append(signed, label);
        const cols = el("div", "who trio");
        const verdict = el("p", "verdict");
        verdict.setAttribute("role", "status");
        box.append(wrap, cols, verdict);
        const [A, B, M] = [a, b, m].map((x) => modPow(g, x, p));
        const col = (role: string, title: string, lines: string[]) => {
          const c = el("div", role);
          c.append(el("h4", "", title), ...lines.map((t) => el("p", "", t)));
          return c;
        };
        const draw = () => {
          if (signed.checked) {
            cols.replaceChildren(
              col("secret", "Alice", [`sends A = ${A}, signed`, `gets ${M} "from Bob"`, "✗ Bob's signature is missing", "stops here"]),
              col("public", "Mallory", [`swaps in M = ${M}`, "can't sign as Alice or Bob", "learns nothing"]),
              col("secret", "Bob", [`sends B = ${B}, signed`, `gets ${M} "from Alice"`, "✗ Alice's signature is missing", "stops here"]),
            );
            verdict.textContent = "✓ The attack fails. This is why websites have certificates: the signature proves who sent the value.";
            return;
          }
          cols.replaceChildren(
            col("secret", "Alice", [`sends A = ${A}`, `gets ${M} "from Bob"`, `key = ${modPow(M, a, p)}`, `writes "${sent.value}"`]),
            col("public", "Mallory", [`swaps in M = ${M} both ways`, `key with Alice = ${modPow(A, m, p)}`, `key with Bob = ${modPow(B, m, p)}`, `reads "${sent.value}"`, `sends "${changed.value}"`]),
            col("secret", "Bob", [`sends B = ${B}`, `gets ${M} "from Alice"`, `key = ${modPow(M, b, p)}`, `reads "${changed.value}"`]),
          );
          verdict.textContent = "✗ Mallory reads and changes everything, and neither side can tell.";
        };
        draw();
      },
    },
    {
      title: "Be the spy",
      intro: "You see p, g and Alice's public value A. Find her secret by trying every possibility in turn.",
      mount(box) {
        race(box, {
          label: "Digits in p", min: 2, max: 7, value: 4, go: "New secret, then crack it",
          head: ["Prime p", "Alice's A", "Secret found", "Tries", "Time"],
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
            return [num(p), num(pub), num(x), num(x), ms(performance.now() - start)];
          },
        });
        box.append(rich("p", "", "Each extra digit makes the search about 10 times longer. Real primes for this have 617 digits or more."));
      },
    },
  ],
  "elliptic-curves": [
    {
      title: "Alice's shortcut",
      intro: "If a spy would have to count every hop, how does Alice make so many? She doubles. Doubling a point takes one step, so she reaches 2G, 4G, 8G and so on quickly, then adds up the ones she needs.",
      mount(box) {
        const curve: FiniteCurve = { a: 1, b: 4, p: 97 };
        const pick = plainSlider(box, "Private key k", 2, 1023, 777, () => draw());
        const chain = el("div", "chain");
        const sum = el("p", "verdict");
        const out = el("div", "bars");
        box.append(chain, sum, out, rich("p", "", "Real private keys have 256 bits. Alice needs fewer than 512 steps. The best known method for a spy takes about 2^128."));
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
            cell.append(el("b", "", bit === 1 ? "G" : `${bit}G`), el("span", "", P ? `(${P.x}, ${P.y})` : "zero"));
            chain.append(cell);
            P = addMod(P, P, curve);
          }
          const steps = chain.children.length - 1 + used.length - 1;
          sum.textContent = `${k}G = ${used.map((u) => (u === 1 ? "G" : `${u}G`)).join(" + ")} = ${total ? `(${total.x}, ${total.y})` : "zero"}`;
          out.replaceChildren(...([["Alice, doubling and adding", steps], ["Spy, one hop at a time", k - 1]] as const).map(([name, n]) => {
            const row = el("div");
            const bar = el("i");
            bar.style.width = `${(n / 1022) * 100}%`;
            row.append(el("b", "", name), el("span", "", `${num(n)} ${n === 1 ? "step" : "steps"}`), bar);
            return row;
          }));
        };
        draw();
      },
    },
    {
      title: "Compare key sizes",
      intro: "Pick a strength and see how large each public key must be to reach it.",
      mount(box) {
        const LEVELS = [[112, 2048, 224], [128, 3072, 256], [192, 7680, 384], [256, 15360, 521]];
        const out = el("div", "bars");
        const pick = plainSlider(box, "Strength", 0, 3, 1, () => draw(), (v) => `${LEVELS[v][0]}-bit`);
        const note = el("p");
        box.append(out, note);
        const draw = () => {
          const [, big, small] = LEVELS[pick.valueAsNumber];
          out.replaceChildren(...([["RSA or classic Diffie–Hellman", big], ["Elliptic curve", small]] as const).map(([name, bits]) => {
            const row = el("div");
            const bar = el("i");
            bar.style.width = `${(bits / 15360) * 100}%`;
            row.append(el("b", "", name), el("span", "", `${num(bits)} bits`), bar);
            return row;
          }));
          note.textContent = `The RSA key is ${Math.round(big / small)} times larger. The gap widens as you ask for more strength.`;
        };
        draw();
        box.append(rich("p", "source", "Equivalent sizes from NIST SP 800-57. A typical website uses 128-bit strength."));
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
        const key = input(box, "Picture key", "sixteen-byte key", 16, () => draw());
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
      intro: "Each row is one round, from the start at the top to round 64 at the bottom. Across are the 256 bits being mixed. A lit bit is different between the two inputs.",
      mount(box) {
        const a = input(box, "First text", "Hello, world", 50, () => draw());
        const b = input(box, "Second text", "Hello, World", 50, () => draw());
        const at = plainSlider(box, "Round to inspect", 0, 64, 12, () => mark());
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
        box.append(note, heat);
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
              img.data.set(on ? [127, 227, 168, 255] : [0, 54, 77, 255], (r * 256 + i) * 4);
            }
            return n;
          });
          cv.getContext("2d")!.putImageData(img, 0, 0);
          mark();
        };
        draw();
        box.append(rich("p", "", "The top stays dark until the changed letter is used. A few rounds later about half the bits differ, and it stays that way to the end."));
      },
    },
    {
      title: "Mine a block",
      intro: "Bitcoin miners look for a number that, added to their data, gives a hash starting with zeros. Hashes can't be steered, so the only way is to keep guessing.",
      mount(box, signal) {
        const data = input(box, "Block data", "Alice pays Bob 5 coins", 40, () => {});
        const zeros = plainSlider(box, "Leading zeros wanted", 1, 5, 3, () => {});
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
            out.replaceChildren(
              el("p", "", done ? `✓ Found it: the number is ${num(n - 1)}` : `Trying ${num(n)} …`),
              el("p", "math", hash),
              el("p", "", done ? `${num(n)} guesses in ${ms(performance.now() - start)}. On average it takes ${num(16 ** goal.length)}.` : ""),
            );
            if (!done) setTimeout(burst);
          };
          burst();
        });
        box.append(go, out);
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
        const out = el("div");
        const note = el("p", "verdict");
        note.setAttribute("role", "status");
        let at = 0;
        pick.addEventListener("change", () => {
          at = 0;
          draw();
        });
        box.append(wrap, view, next, note, out, rich("p", "", "The defect is |u|·|v| / |det B|, which is 1 for perpendicular vectors. In dimension 2 this always finds a shortest vector, in O(log) steps. LLL extends the idea to n dimensions in polynomial time, but the guarantee weakens to a factor of about 2^(n/2). At the block sizes needed to break ML-KEM, the better BKZ algorithm takes far too long."));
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
          out.replaceChildren(table("", steps.slice(0, at + 1).map(({ basis: [a, b], times }, i) => [
            i ? minus(`Subtract ${times}×`) : "Start", minus(`(${a.join(", ")})`), minus(`(${b.join(", ")})`), ((size(a) * size(b)) / 13).toFixed(2),
          ]), ["Step", "Shorter u", "Longer v", "Defect"]));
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
        const letter = input(box, "Letter", "K", 1, () => draw());
        const size = plainSlider(box, "Size of the errors", 0, 12, 1, () => draw());
        const out = el("div");
        const note = el("p", "verdict");
        box.append(button("Encrypt again with new random rows", () => draw()), note, out);
        const draw = () => {
          const code = Math.min((letter.value || " ").charCodeAt(0), 255);
          const b = lwe(A, S, [1, -1, 2, 0, -2, 1].map((v) => v * size.valueAsNumber), 97);
          let back = 0;
          const rows = Array.from({ length: 8 }, (_, i) => {
            const bit = (code >> (7 - i)) & 1;
            const mask = 1 + rand(63);
            const { u, v } = lweEncrypt(A, b, [0, 1, 2, 3, 4, 5].filter((r) => (mask >> r) & 1), bit, 97);
            const dec = lweDecrypt(u, v, S, 97);
            back = back * 2 + dec.bit;
            return [String(bit), `(${u.join(", ")}), ${v}`, String(dec.left), `${dec.bit} ${dec.bit === bit ? "✓" : "✗"}`];
          });
          out.replaceChildren(table("", rows, ["Bit", "Sent: u, v", "After subtracting", "Read as"]));
          note.textContent = back === code
            ? `✓ Received “${String.fromCharCode(back)}” correctly.`
            : "✗ Garbled: the errors piled up past a quarter of 97, so some bits were misread.";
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
        const one = plainSlider(box, "First message", 0, 15, 11, () => draw(), show);
        const two = plainSlider(box, "Second message", 0, 15, 6, () => draw(), show);
        const out = el("div");
        box.append(out);
        const draw = () => {
          const [a, b] = [show(one.valueAsNumber), show(two.valueAsNumber)];
          const forged = Array.from({ length: 16 }, (_, v) => show(v)).filter((m) => m !== a && m !== b && [...m].every((c, i) => c === a[i] || c === b[i]));
          const chips = el("div", "chips");
          chips.append(...forged.map((m) => el("span", "", m)));
          const known = [0, 1, 2, 3].reduce((n, i) => n + (a[i] === b[i] ? 1 : 2), 0);
          out.replaceChildren(
            el("p", "verdict", a === b ? "Same message twice: nothing new was revealed." : `${known} of 8 secrets are now public. You can forge ${forged.length} new ${forged.length === 1 ? "message" : "messages"}${forged.length ? ":" : "."}`),
            chips,
          );
          if (forged.length) {
            const m = forged[0];
            out.append(el("p", "", `For example, ${m} is signed by revealing ${[...m].map((c, i) => toHex(secrets[i][+c].slice(0, 2))).join(", ")}, all of which you have seen.`));
          }
        };
        draw();
      },
    },
  ],
  codes: [
    {
      title: "Send text over a noisy line",
      intro: "The same message is sent twice, once bare and once with the 7-bit code. Turn up the noise and compare what arrives.",
      mount(box) {
        const msg = input(box, "Text to send", "Meet me at the station at noon", 40, () => draw());
        const noise = plainSlider(box, "Chance that each bit flips", 0, 15, 3, () => draw(), (v) => `${v}%`);
        const out = el("div", "readout");
        box.append(button("Send again", () => draw()), out);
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
          const wrong = (t: string) => `${[...t].filter((c, i) => c.charCodeAt(0) !== codesOf[i]).length} of ${codesOf.length} characters wrong`;
          out.replaceChildren(
            el("h4", "", `Without the code: ${wrong(bare)}`), el("p", "math", bare),
            el("h4", "", `With the code: ${wrong(fixed)}`), el("p", "math", fixed),
          );
        };
        draw();
        box.append(rich("p", "", "At high noise two bits in a group often flip together, which this small code can't repair."));
      },
    },
  ],
};
