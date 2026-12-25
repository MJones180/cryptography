import { gcd, modPow, powSteps, sup } from "../crypto/math";
import { rsaKey } from "../crypto/rsa";
import { level } from "../level";
import { scene } from "../scene";
import { cookies, flow, sides } from "../simple";
import { glyph } from "../story";
import { dot, el, line, select, slider, svg, tag, text, type Viz } from "../ui";

const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29];

export const rsa: Viz = {
  id: "rsa",
  name: "RSA",
  full: "Rivest–Shamir–Adleman, after its three inventors",
  group: "Used everywhere",
  job: "Encryption and signatures",
  quick: "RSA is built on prime numbers, such as 7 and 13, which only 1 and themselves divide evenly. Multiplying two primes takes an instant, but splitting the answer back into those primes is practically impossible when they are huge. Anyone can lock a message using the answer, but only someone who knows the two primes can unlock it.",
  facts: {
    used: "Everywhere, mostly for signatures on websites and software. New systems often pick elliptic curves instead.",
    lock: "Prime factorization: given n = p × q, find p and q.",
    quantum: "Broken by a large quantum computer.",
  },
  more: [
    { title: "How big are the real numbers?", text: "Real RSA uses primes of about 308 digits each, so their product has 617 digits (2048 bits). The largest RSA challenge number factored so far has 260 digits, announced in September 2026. Each extra digit makes the job harder, so 617 digits is still far out of reach." },
    { title: "What real RSA adds", text: "Random padding, called OAEP for encryption and PSS for signatures. Without it, the same message always gives the same ciphertext, so an attacker could guess messages and check them." },
    { title: "Signing is the same trick reversed", text: "Use the private key first and the public key second. Only the owner can produce the signature, but anybody can check it." },
    { title: "Why not use it for everything?", text: "It is slow and only handles short messages. In practice RSA proves identity or protects a small key, and AES encrypts the actual data." },
  ],
  mount(ctx) {
    // Pairs whose public exponent e differs from both primes, so that no secret number is also a public one.
    const primes = select(ctx, "Secret primes p and q", {
      "5,11": "5 and 11", "5,17": "5 and 17", "7,13": "7 and 13", "11,13": "11 and 13",
    }, "7,13", () => {
      msg.setMax(key().n - 1);
      guess.setMax(key().q);
      hops.setMax(key().d);
      hops.value = key().d;
      redraw();
    });
    const key = () => {
      const [p, q] = primes.value.split(",").map(Number);
      return rsaKey(p, q);
    };
    const msg = slider(ctx, { label: "Message m (a number)", min: 2, max: 90, value: 18 }, () => redraw());

    const guess = slider(ctx, { label: "Number of rows to try", min: 2, max: 13, value: 3, play: 900 }, () => redraw());
    const people = slider(ctx, { label: "People sharing", min: 2, max: 6, value: 3, play: 1100 }, () => redraw());
    const hops = slider(ctx, { label: "Hops around the clock", min: 0, max: 29, value: 29, play: 160 }, () => redraw());

    const ring = (w: number, dir: "encrypt" | "decrypt") => {
      const { n, e } = key();
      const m = msg.value;
      const c = modPow(m, e, n);
      const h = Math.min(w, 520);
      const [cx, cy, R] = [w / 2, h / 2, h / 2 - 48];
      const at = (i: number): [number, number] => {
        const a = (i / n) * 2 * Math.PI - Math.PI / 2;
        return [cx + R * Math.cos(a), cy + R * Math.sin(a)];
      };
      const arc = (i: number, j: number, cls: string, bow = 0) => {
        const [[x1, y1], [x2, y2]] = [at(i), at(j)];
        return `<path d="M${x1} ${y1}Q${(x1 + x2) / 2 - (y2 - y1) * bow} ${(y1 + y2) / 2 + (x2 - x1) * bow} ${x2} ${y2}" class="${cls}"/>`;
      };
      let s = "";
      for (let i = 0; i < n; i++) s += arc(i, modPow(i, e, n), "faint");
      for (let i = 0; i < n; i++) s += dot(...at(i), 3.5, "node", `${i} encrypts to ${modPow(i, e, n)}`);
      if (c !== m) s += dir === "encrypt" ? arc(m, c, "stroke public arrow", 0.12) : arc(c, m, "stroke secret arrow", 0.12);
      const [[mx, my], [kx, ky]] = [at(m), at(c)];
      s += dot(kx, ky, 9, "fill public") + dot(mx, my, 9, "fill result");
      s += tag(mx, my, c === m ? `m = c = ${m}` : `message ${m}`, w, my > cy);
      if (c !== m) s += tag(kx, ky, `ciphertext ${c}`, w, ky > cy);
      ctx.stage.innerHTML = svg(w, h, `Ring of ${n} numbers. ${m} encrypts to ${c}.`, s);
    };

    /** n dots in a chosen number of rows. Only a factor of n leaves none over. */
    const rectangle = (w: number) => {
      const { n } = key();
      const rows = guess.value;
      const [cols, left] = [Math.floor(n / rows), n % rows];
      const wide = cols + (left ? 1.6 : 0);
      const size = Math.min(w / wide, 330 / rows, 34);
      const [x0, y0] = [(w - size * wide) / 2, 62];
      let s = text(w / 2, 26, left ? `${rows} rows of ${cols}, with ${left} left over  ✗` : `${rows} rows of ${cols}, a perfect rectangle  ✓`, "big fit");
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) s += dot(x0 + (c + 0.5) * size, y0 + (r + 0.5) * size, size * 0.38, left ? "node" : "fill result");
        if (r < left) s += dot(x0 + (cols + 1.1) * size, y0 + (r + 0.5) * size, size * 0.38, "fill length");
      }
      ctx.stage.innerHTML = svg(w, y0 + rows * size + 16, `${n} dots in ${rows} rows, ${left} left over`, s);
    };

    /** Hops of e around a clock with phi positions; d hops land on 1. */
    const clock = (w: number) => {
      const { phi, e, d } = key();
      const count = hops.value;
      const h = Math.min(w, 480);
      const [cx, cy, R] = [w / 2, h / 2 + 12, h / 2 - 44];
      const at = (i: number, r = R): [number, number] => {
        const a = (i / phi) * 2 * Math.PI - Math.PI / 2;
        return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
      };
      // The path winds slowly inward so that each lap stays visible.
      const depth = w < 440 ? 0.16 : 0.36;
      const hop = (k: number) => at((k * e) % phi, (R - 12) * (1 - (depth * k) / d));
      let s = "";
      for (let i = 0; i < phi; i++) s += dot(...at(i), 3.5, "node", `position ${i}`);
      const path = Array.from({ length: count + 1 }, (_, i) => hop(i));
      s += `<path class="stroke secret thin" d="M${path.map((p) => p.join(" ")).join("L")}"/>`;
      const here = (count * e) % phi;
      const [x, y] = hop(count);
      const [x0, y0] = at(0);
      const [x1, y1] = at(1);
      s += line(x, y, ...at(here), `drop ${count === d ? "result" : "secret"}`);
      s += text(x0 - 7, y0 - 12, 0, "tag") + text(x1 + 7, y1 - 12, 1, "tag");
      s += dot(...at(0), 7, "fill public") + dot(...at(1), 7, "fill result") + dot(x, y, 9, `fill ${count === d ? "result" : "secret"}`);
      if (level() === "simple") {
        s += text(cx, cy - 8, `${count} ${count === 1 ? "stride" : "strides"}`, "big") + text(cx, cy + 22, count === d ? "landed on 1" : "keep walking", "mid");
        if (count === d) s += text(cx, cy + 48, `private key: ${d}`, "mid");
        ctx.stage.innerHTML = svg(w, h, `Clock after ${count} strides`, s);
        return;
      }
      s += text(cx, cy - 8, `${count} ${count === 1 ? "hop" : "hops"} of ${e}`, "big") + text(cx, cy + 22, `${Math.floor((count * e) / phi)} full laps, now at ${here}`, "mid");
      if (count === d) s += text(cx, cy + 48, w < 440 ? `so d = ${d}` : `Landed on 1, so d = ${d}`, "mid");
      ctx.stage.innerHTML = svg(w, h, `Clock with ${phi} positions after ${count} hops of ${e}`, s);
    };

    /** The numbers 1..n in p rows of q, so n is visibly p times q. */
    const grid = (mark: (v: number) => string) => {
      const { q, n } = key();
      const box = el("div", "numbers");
      box.style.gridTemplateColumns = `repeat(${q}, 1fr)`;
      for (let v = 1; v <= n; v++) box.append(el("span", mark(v), String(v)));
      ctx.stage.replaceChildren(box);
    };

    /** Steps shown as objects at the simple level. Steps 3 and 6 use the same picture at both levels. */
    const plainPicture = (w: number): boolean => {
      const { p, q, n, phi, e, d } = key();
      const [m, c] = [msg.value, modPow(msg.value, e, n)];
      const padlock = `${n} and ${e}`;
      if (ctx.step === 1) {
        const share = people.value;
        ctx.stage.replaceChildren(cookies(6, share, `6 cookies, ${share} people`), cookies(7, share, `7 cookies, ${share} people`));
      } else if (ctx.step === 2) ctx.stage.innerHTML = sides(w, p, q);
      else if (ctx.step === 4) ctx.stage.replaceChildren(
        flow("Alice", [{ value: p, note: "prime", role: "secret" }, { value: q, note: "prime", role: "secret" }], { value: phi, note: "helper number", role: "secret" }),
        flow("Spy", { art: "spy", value: n, note: "only the total", role: "public" }, { art: "ask", note: "stuck here" }));
      else if (ctx.step === 5) ctx.stage.replaceChildren(
        flow("Alice makes one padlock", [{ value: n, note: "the total", role: "public" }, { value: e, note: "second number", role: "public" }], { art: "open", value: padlock, note: "open padlock", role: "public" }),
        flow("Everyone gets a copy", { art: "open", note: "public key", role: "public" }, [{ art: "person", note: "Bob" }, { art: "person", note: "anyone" }, { art: "spy", note: "even the spy" }]));
      else if (ctx.step === 7) {
        ctx.stage.replaceChildren(scene(
          [{ art: "person", name: "Bob", says: [`Locks ${m} with Alice's padlock`] }, { art: "person", name: "Alice", says: ["Holds the only key"], badge: { art: "key" } }],
          [{ text: String(c), art: "shut", role: "public" }], { label: "A spy sees", sees: String(c) }));
      } else if (ctx.step === 8) {
        let wrong = d + 1;
        while (modPow(c, wrong, n) === m && wrong < d + phi) wrong++;
        ctx.stage.replaceChildren(
          flow("Alice has the right key", { art: "mess", value: c, note: "locked message", role: "public" }, { art: "key", value: d, note: "private key", role: "secret" }, { art: "opened", value: m, note: "the message!", role: "result" }),
          flow("A spy guesses a key", { art: "mess", value: c, note: "locked message", role: "public" }, { art: "key", value: wrong, note: "wrong key" }, { art: "torn", value: modPow(c, wrong, n), note: "nonsense" }));
      } else return false;
      return true;
    };

    const redraw = ctx.onDraw((w) => {
      const { p, q, n, phi, e, d } = key();
      const m = msg.value;
      const c = modPow(m, e, n);
      const wraps = (e * d - 1) / phi;
      msg.show(ctx.step >= 7);
      hops.show(ctx.step === 6);
      guess.show(ctx.step === 3);
      people.show(ctx.step === 1 && level() === "simple");
      primes.show(ctx.step !== 1 || level() !== "simple");
      const tries = [2, 3, 5, 7, 11, 13].filter((t) => t <= p);

      const drawn = level() === "simple" && plainPicture(w);
      if (drawn) { /* done above */ }
      else if (ctx.step === 1) {
        const box = el("div", "numbers");
        box.style.gridTemplateColumns = "repeat(6, 1fr)";
        for (let v = 1; v <= 30; v++) box.append(el("span", v === p || v === q ? "secret" : PRIMES.includes(v) ? "on" : "", String(v)));
        ctx.stage.replaceChildren(box);
      }
      else if (ctx.step === 2) ctx.stage.innerHTML = sides(w, p, q);
      else if (ctx.step === 3) rectangle(w);
      else if (ctx.step === 4) grid((v) => (gcd(v, n) === 1 ? "on" : "off"));
      else if (ctx.step === 5) {
        const box = el("div", "numbers");
        box.style.gridTemplateColumns = "repeat(6, 1fr)";
        for (let v = 2; v <= Math.min(phi - 1, 31); v++) box.append(el("span", v === e ? "public" : gcd(v, phi) === 1 ? "on" : "off", String(v)));
        ctx.stage.replaceChildren(box);
      }
      else if (ctx.step === 6) clock(w);
      else if (ctx.step === 7) ring(w, "encrypt");
      else if (ctx.step === 8) ring(w, "decrypt");
      else if (ctx.step === 9) {
        const simply = level() === "simple";
        const box = el("div", "ladder");
        const head = (art: string, who: string) => {
          const cell = el("div", "who-is");
          const disc = el("div", "disc");
          disc.append(glyph(art));
          cell.append(disc, el("b", "", who));
          return cell;
        };
        box.append(el("i"), head("person", "Alice"), head("spy", "Spy"));
        for (const [name, alice, spy, role] of simply ? [
          ["padlock", `${n} and ${e}`, `${n} and ${e}`, "public"],
          ["two primes", `${p} and ${q}`, `must split ${n}`, "secret"],
          ["helper number", String(phi), "needs the primes", "secret"],
          ["private key", String(d), "needs the helper", "secret"],
          ["message", String(m), "needs the key", "result"],
        ] : [
          ["n, e and c", `${n}, ${e}, ${c}`, `${n}, ${e}, ${c}`, "public"],
          ["p and q", `${p} and ${q}`, `must factor ${n}`, "secret"],
          ["φ", String(phi), "needs p and q", "secret"],
          ["d", String(d), "needs φ", "secret"],
          ["message", String(m), "needs d", "result"],
        ]) box.append(el("b", "", name), el("span", role, alice), el("span", role === "public" ? role : "locked", role === "public" ? spy : `✗ ${spy}`));
        ctx.stage.replaceChildren(box);
      }

      return [
        { title: "Pick two secret primes", quick: "A prime divides evenly only by 1 and itself. These two are the whole secret.", math: [`p = ${p},  q = ${q}`],
          detail: ["The person who wants to receive messages, call them Alice, picks two prime numbers at random and tells nobody.", "Everything else in RSA is worked out from these two numbers. Anyone who learns them can read every message."] },
        { title: "Multiply them", quick: "The product n becomes public. This is the easy direction.", math: [`n = p × q = ${p} × ${q} = ${n}`],
          detail: ["Multiplication is quick at any size: a computer multiplies two 308-digit primes in well under a millisecond.", `Alice publishes n = ${n}, but not the ${p} and ${q} that made it.`] },
        { title: "Notice how hard it is to undo", quick: "Going from n back to p and q is prime factorization. This is the lock.", math: [`${n} = ? × ?`, `Now trying ${guess.value}: ${n} ÷ ${guess.value} = ${Math.floor(n / guess.value)} remainder ${n % guess.value}`, `Only primes need checking: ${tries.join(", ")}`],
          detail: [`Factoring ${n} means arranging ${n} dots into a perfect rectangle. Try different numbers of rows: almost all leave some dots over.`, `To undo step 2 you have to hunt for a number that divides ${n} evenly. With a number this small you find it at once. With a real 617-digit n, no known method would finish in the age of the universe.`, "Each extra digit makes the search harder. Clever methods beat trying every prime, but even they are hopeless at 617 digits. That gap between easy multiplying and hard factoring is all that protects RSA."] },
        { title: "Compute a secret helper number", quick: `Count the numbers up to ${n} that share no factor with it. Knowing p and q makes this instant.`, math: [`φ = (p − 1) × (q − 1) = ${p - 1} × ${q - 1} = ${phi}`],
          detail: ["This count is written φ, the Greek letter phi. It matters because exponents repeat in a cycle tied to φ, and step 6 uses that cycle to build an undo button.", "Without p and q, finding φ is exactly as hard as factoring n. So φ stays secret too."] },
        { title: "Choose the public exponent", quick: `Pick a small number e that shares no factor with ${phi}.`, math: [`e = ${e}`, `Public key: (n = ${n}, e = ${e})`],
          detail: [`Here the smallest odd choice that works is ${e}. If e shared a factor with φ, step 6 would have no answer.`, "Real systems nearly always use e = 65,537. It isn't secret."] },
        { title: "Work out the private exponent", quick: "Find d, the number that undoes e.", math: [`Need e × d to leave remainder 1 when divided by ${phi}`, `${e} × ${d} = ${e * d} = ${wraps} × ${phi} + 1`, `Private key: d = ${d}`],
          detail: [`Think of a clock with ${phi} positions. Hop ${e} places at a time, and after ${d} hops you have gone around ${wraps} times and landed on 1. That is why d undoes e: doing both amounts to a whole number of laps plus one single step.`, `You can find it by hand: try 1 × ${phi} + 1, 2 × ${phi} + 1, and so on until one divides evenly by ${e}. That happens at ${wraps} × ${phi} + 1 = ${e * d}, and ${e * d} ÷ ${e} = ${d}. Computers use a faster method, the extended Euclidean algorithm.`, "This step needs φ, which needs p and q. That is why only Alice can do it."] },
        { title: "Encrypt with the public key", quick: `Raise the message to the power e and keep the remainder after dividing by ${n}.`, math: [`c = ${m}${sup(e)} mod ${n} = ${c}`, ...powSteps(m, e, n)],
          detail: ["“mod” means “the remainder after dividing by”. For example, 17 mod 5 = 2.", "Bob turns his message into a number m and uses only Alice's public values. The ring shows every possible message; the faint lines show where each one lands, with no visible pattern.", ...(c === m ? ["This particular message encrypts to itself. Every RSA key has a few of these; with real sizes and padding you never meet one."] : [])] },
        { title: "Decrypt with the private key", quick: "Raise the ciphertext to the power d. The original message comes back.", math: [`m = ${c}${sup(d)} mod ${n} = ${modPow(c, d, n)}`, ...powSteps(c, d, n)],
          detail: [`Encrypting and then decrypting raises m to the power e × d = ${e * d}. Step 6 chose d so that this is ${wraps} full cycles of ${phi} plus 1. The full cycles cancel out, leaving m to the power 1, which is m.`] },
        { title: "See why a spy is stuck", quick: "The spy has n, e and the ciphertext, but reading it leads back to factoring.", math: [`${c} → needs d → needs φ → needs p and q → must factor ${n}`],
          detail: ["No one has proved that factoring is the only way in, but almost 50 years of attempts haven't found a better one for properly padded RSA.", "A big enough quantum computer would change that. Shor's algorithm factors quickly, which is why the quantum-safe methods in the menu exist."] },
      ];
    });
  },
};
