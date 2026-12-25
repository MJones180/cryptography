import { babai, combine, lwe, lweDecrypt, lweEncrypt, solveMod, type Basis, type Vec } from "../crypto/lattice";
import { level } from "../level";
import { clues, dials } from "../simple";
import { dot, el, line, select, slider, svg, tag, text, type Role, type Viz } from "../ui";

const GOOD: Basis = [[4, 1], [-1, 3]];
// Same lattice, long and nearly parallel vectors: 3g1 + 2g2 and 4g1 + 3g2.
const BAD: Basis = [combine(GOOD, 3, 2), combine(GOOD, 4, 3)];
const Q = 97;
const A = [[14, 83, 5, 61], [72, 9, 44, 30], [21, 56, 90, 3], [67, 38, 12, 79], [8, 95, 27, 50], [41, 19, 63, 88]];
const S = [23, 7, 58, 91];
const E = [1, -1, 2, 0, -2, 1];
const ROWS = [0, 2, 5];
// Non-breaking spaces keep a point on one line.
const v2 = (v: Vec) => `(${v[0]},\u00a0${v[1]})`;
const col = (v: number[]) => v.map((x) => [x]);

function matrix(rows: number[][], name: string, role: Role, picked: number[] = []): HTMLElement {
  const box = el("div", `matrix ${role}`);
  const grid = el("div", "cells");
  grid.style.gridTemplateColumns = `repeat(${rows[0].length}, auto)`;
  rows.forEach((row, i) => grid.append(...row.map((v) => el("span", picked.includes(i) ? "picked" : "", String(v)))));
  box.append(grid, el("p", "", name));
  return box;
}
const equation = (...parts: (HTMLElement | string)[]) => {
  const box = el("div", "equation");
  box.append(...parts.map((p) => (typeof p === "string" ? el("b", "", p) : p)));
  return box;
};

export const lattice: Viz = {
  id: "lattices",
  name: "Lattices (ML-KEM)",
  full: "ML-KEM, short for Module-Lattice-Based Key-Encapsulation Mechanism",
  group: "New and growing",
  job: "Quantum-safe keys",
  ownColors: { simple: [3, 4, 7, 9], advanced: [3, 4, 7, 9] },
  quick: "A lattice is a regular grid of points. Finding the grid point nearest to a given spot is easy with a tidy description of the grid and very hard with a messy one, once there are hundreds of dimensions. The version in use hides a secret behind equations with small deliberate errors.",
  facts: {
    used: "Growing fast. ML-KEM already protects a large share of web traffic, usually alongside X25519. ML-DSA signatures are following.",
    lock: "Learning with errors: solve equations whose answers are all slightly wrong.",
    quantum: "Believed safe. This is the main replacement for RSA and elliptic curves.",
  },
  more: [
    { title: "How big are the real numbers?", text: "ML-KEM-768 works mod 3,329 with a secret of 768 small numbers, against 4 here. Structured matrices keep the public key down to 1,184 bytes." },
    { title: "How grids and equations connect", text: "All combinations of the columns of A, together with multiples of 97, form a lattice, and b is a spot close to one of its points. Finding the secret means finding that nearest point, as in steps 3 and 4.", advanced: true },
    { title: "The names you'll see", text: "ML-KEM was called Kyber and agrees on keys. ML-DSA was called Dilithium and makes signatures. NIST published both as standards in August 2024." },
    { title: "Why switch before quantum computers exist?", text: "Traffic recorded today could be decrypted later. Key agreement is therefore moving first, and signatures can follow." },
  ],
  mount(ctx) {
    let target: Vec = [-8.4, -0.1];
    const noise = slider(ctx, { label: "Size of the errors", min: 0, max: 3, value: 1 }, () => redraw());
    const bit = select(ctx, "Secret bit to send", { "0": "0 (no)", "1": "1 (yes)" }, "1", () => redraw());

    let toLattice: ((x: number, y: number) => Vec) | null = null;
    const move = (e: PointerEvent) => {
      if (!toLattice || (e.type === "pointermove" && !e.buttons)) return;
      const box = ctx.stage.getBoundingClientRect();
      target = toLattice(e.clientX - box.left, e.clientY - box.top);
      redraw();
    };
    ctx.stage.addEventListener("pointerdown", (e) => {
      if (toLattice) ctx.stage.setPointerCapture(e.pointerId);
      move(e);
    });
    ctx.stage.addEventListener("pointermove", move);

    const drawGrid = (w: number, showGood: boolean, showBad: boolean, showTarget: boolean) => {
      const h = Math.min(Math.max(w * 0.8, 340), 480);
      // Close up for the first step. After that, far enough out to fit both long arrows.
      const near = !showBad && !showTarget;
      const u = near ? Math.max(w / 22, 18) : Math.min(w / 27, h / 16.5);
      const [ox, oy] = near ? [w / 2, h / 2] : [w * 0.44, h * 0.86];
      const X = (x: number) => ox + x * u;
      const Y = (y: number) => oy - y * u;
      const inside = (p: Vec) => X(p[0]) > 6 && X(p[0]) < w - 6 && Y(p[1]) > 6 && Y(p[1]) < h - 6;
      if (showTarget) toLattice = (x, y) => [(x - ox) / u, (oy - y) / u];
      const arrow = (from: Vec, to: Vec, cls: string) => line(X(from[0]), Y(from[1]), X(to[0]), Y(to[1]), cls);
      // The region whose targets all round to the same grid point.
      const cell = (b: Basis, c: Vec, cls: string) => {
        const pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => combine(b, i / 2, j / 2));
        return `<path class="cell ${cls}" d="M${pts.map((p) => `${X(p[0] + c[0])} ${Y(p[1] + c[1])}`).join("L")}Z"/>`;
      };
      const [good, bad] = [babai(GOOD, target), babai(BAD, target)];
      let s = "";
      if (showTarget && showBad) s += cell(BAD, bad.point, "public");
      if (showTarget && showGood) s += cell(GOOD, good.point, "secret");
      for (let i = -40; i <= 40; i++)
        for (let j = -40; j <= 40; j++) {
          const p = combine(GOOD, i, j);
          if (inside(p)) s += dot(X(p[0]), Y(p[1]), near ? 6 : 4.5, "node", v2(p));
        }
      if (showBad) s += BAD.map((b) => arrow([0, 0], b, "stroke public arrow tip")).join("");
      if (showGood) s += GOOD.map((b) => arrow([0, 0], b, "stroke secret arrow tip")).join("");
      if (showTarget) {
        if (showBad) s += arrow(target, bad.point, "drop public") + dot(X(bad.point[0]), Y(bad.point[1]), 8, "fill public");
        if (showGood) s += arrow(target, good.point, "drop secret") + dot(X(good.point[0]), Y(good.point[1]), 8, "fill secret");
        s += dot(X(target[0]), Y(target[1]), 9, "fill result") + tag(X(target[0]), Y(target[1]), "target", w, good.point[1] > target[1]);
      }
      ctx.stage.innerHTML = svg(w, h, "Grid of points with arrows", s);
    };

    /** Each number of the secret on its own 0 to 96 line, with the attacker's answer beside the truth. */
    const misses = (w: number, guess: number[], solved: boolean) => {
      const X = (v: number) => 24 + (v / (Q - 1)) * (w - 48);
      const simply = level() === "simple";
      let s = simply ? "" : text(24, 24, "0", "muted") + text(w - 24, 24, String(Q - 1), "muted");
      S.forEach((real, i) => {
        const y = 80 + i * 82;
        s += line(X(0), y, X(Q - 1), y, "axis");
        s += simply ? text(X(0), y - 24, `Secret number ${i + 1}`, "mid", "start") : text(X(real), y + 34, real, "mid");
        if (guess[i] !== undefined && guess[i] !== real) s += line(X(real), y, X(guess[i]), y, "span");
        s += dot(X(real), y, 11, "fill secret", `Real: ${real}`);
        if (guess[i] === undefined) return;
        s += dot(X(guess[i]), y, solved ? 6 : 11, "fill result", `Attacker's answer: ${guess[i]}`);
        if (guess[i] !== real && !simply) s += text(X(guess[i]), y - 20, guess[i], "mid");
      });
      ctx.stage.innerHTML = svg(w, 370, "Attacker's answers compared with the real secret", s);
      ctx.stage.append(el("p", "caption", solved ? `✓ They match: without ${simply ? "mistakes" : "errors"} the secret is exposed.` : `✗ Wrong answers: the small ${simply ? "mistakes" : "errors"} ruined the calculation.`));
    };

    /** Decryption as a place on a ring of 97: near the top reads as 0, near the bottom as 1. */
    const ring = (w: number, left: number, read: number, sent: number) => {
      const h = Math.min(w, 460);
      const simply = level() === "simple";
      const [cx, cy, R] = [w / 2, h / 2, h / 2 - 60];
      const at = (i: number, r = R): [number, number] => {
        const a = (i / Q) * 2 * Math.PI - Math.PI / 2;
        return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
      };
      let s = "";
      for (let i = 0; i < Q; i++) {
        const one = i > Q / 4 && i < (3 * Q) / 4;
        s += dot(...at(i), Math.min(6, R * 0.027), one ? "fill public" : "node", `${i} reads as ${one ? 1 : 0}`);
      }
      s += line(...at(Q / 4, R - 26), ...at(Q / 4, R + 22), "split") + line(...at((3 * Q) / 4, R - 26), ...at((3 * Q) / 4, R + 22), "split");
      s += line(cx, cy, ...at(left, R - 14), "stroke result") + dot(...at(left), 11, "fill result");
      s += text(cx, 24, simply ? "this half means no" : "this half reads as 0", "mid") + text(cx, h - 12, simply ? "this half means yes" : "this half reads as 1", "mid");
      // Keep the words on the side away from the pointer.
      const y = read ? cy - 46 : cy + 40;
      s += simply ? text(cx, y + 10, read ? "It's a yes" : "It's a no", "big fit") : text(cx, y, `landed on ${left}`, "big fit") + text(cx, y + 28, `so the bit is ${read}`, "mid");
      s += dot(...at(sent * 48, R + 17), 4, "fill length", `With no errors it would land exactly on ${sent * 48}`);
      ctx.stage.innerHTML = svg(w, h, `Ring of 97 positions. The result ${left} reads as ${read}.`, s);
    };

    const redraw = ctx.onDraw((w) => {
      const at = ctx.step;
      toLattice = null;
      const dragging = at === 3 || at === 4;
      ctx.stage.classList.toggle("draggable", dragging);
      noise.show(at >= 6);
      bit.show(at >= 8);
      const e = E.map((v) => v * noise.value);
      const clean = lwe(A, S, E.map(() => 0), Q);
      const b = lwe(A, S, e, Q);
      const guess = solveMod(A.slice(0, 4), b.slice(0, 4), Q) ?? [];
      const solved = guess.every((v, i) => v === S[i]);
      const { u, v } = lweEncrypt(A, b, ROWS, +bit.value, Q);
      const dec = lweDecrypt(u, v, S, Q);
      const us = u.reduce((sum, x, i) => sum + x * S[i], 0);
      const drift = ROWS.reduce((sum, i) => sum + e[i], 0);
      const [good, bad] = [babai(GOOD, target).point, babai(BAD, target).point];
      const dist = (p: Vec) => Math.hypot(p[0] - target[0], p[1] - target[1]).toFixed(1);

      if (at === 1) drawGrid(w, true, false, false);
      if (at === 2) drawGrid(w, true, true, false);
      if (at === 3) drawGrid(w, true, false, true);
      if (at === 4) drawGrid(w, true, true, true);
      if (level() === "simple" && [5, 6, 8].includes(at)) {
        if (at < 8) ctx.stage.replaceChildren(
          clues(A.slice(0, 3), (at === 5 ? clean : b).slice(0, 3), clean.slice(0, 3), Q));
        else ctx.stage.replaceChildren(
          clues(ROWS.map((r) => A[r]), ROWS.map((r) => b[r]), ROWS.map((r) => b[r]), Q, ROWS.map((r) => `Clue ${r + 1}`)),
          dials(["three clues added up", lweEncrypt(A, b, ROWS, 0, Q).v, Q], [+bit.value ? "yes: turn it half way" : "no: leave it alone", v, Q]));
      } else if (at === 5) ctx.stage.replaceChildren(equation(matrix(A, "A, public", "public"), "×", matrix(col(S), "s, secret", "secret"), "=", matrix(col(clean), "exact answers", "")));
      else if (at === 6) ctx.stage.replaceChildren(equation(matrix(A, "A, public", "public"), "×", matrix(col(S), "s, secret", "secret"), "+", matrix(col(e), "e, errors", "secret"), "=", matrix(col(b), "b, public", "public")));
      else if (at === 7) misses(w, guess, solved);
      else if (at === 8) ctx.stage.replaceChildren(equation(matrix(A, "A, public", "public", ROWS), matrix(col(b), "b, public", "public", ROWS)), equation("add up →", matrix([u], "u", "public"), matrix([[v]], "v", "public")));
      if (at === 9) ring(w, dec.left, dec.bit, +bit.value);

      return [
        { title: "Build a grid from two arrows", quick: "Every dot is some number of steps along one arrow plus some along the other.", math: [`Arrows: ${GOOD.map(v2).join(" and ")}`, `Example: 2 of the first + 1 of the second = ${v2(combine(GOOD, 2, 1))}`],
          detail: ["This grid is the lattice. The arrows that generate it are called a basis."] },
        { title: "Describe the same grid badly", quick: "The long blue arrows produce exactly the same dots.", math: [`${v2(BAD[0])} = 3 of the first + 2 of the second`, `${v2(BAD[1])} = 4 of the first + 3 of the second`],
          detail: ["One grid has endlessly many descriptions. Short, nearly square arrows are helpful. Long arrows pointing almost the same way are not, even though they are just as correct.", "Turning a good description into a bad one is easy. Going back is hard in high dimensions."] },
        { title: "Find the nearest dot with good arrows", quick: "Drag the target. Measure it in arrow steps and round to whole steps.", math: [`Target (${target.map((x) => x.toFixed(1)).join(",\u00a0")}) → ${v2(good)}, distance ${dist(good)}`],
          detail: ["The orange patch is every target that rounds to the same dot. It is compact, so the answer is always close by."] },
        { title: "Try again with bad arrows", quick: "The same rounding with the blue arrows can land far away.", math: [`Good arrows: ${v2(good)}, distance ${dist(good)}`, `Bad arrows: ${v2(bad)}, distance ${dist(bad)}`],
          detail: ["The blue patch is a long sliver, so its dot may be nowhere near the target.", "On a flat picture you can spot the nearest dot by eye. In hundreds of dimensions nobody can, and all known methods, including quantum ones, take impractically long. That's the lock."] },
        { title: "Turn it into equations", quick: "In practice the grid is written as a table of numbers. Multiply it by a secret list.", math: [`Row 1: 14×23 + 83×7 + 5×58 + 61×91 = ${14 * 23 + 83 * 7 + 5 * 58 + 61 * 91} → ${clean[0]} (mod 97)`],
          detail: ["The rest of the steps are a miniature of how ML-KEM works. “mod 97” means keep the remainder after dividing by 97.", "If we published these exact answers, anyone could solve for the secret with school algebra."] },
        { title: "Add small errors", quick: "Nudge each answer slightly. The table and nudged answers are the public key.", math: [`b = A × s + e`, `Row 1: ${clean[0]} ${e[0] < 0 ? "−" : "+"} ${Math.abs(e[0])} → ${b[0]}`],
          detail: ["The secret list and the errors both stay private. The name for this puzzle is “learning with errors”, or LWE."] },
        { title: "See why an attacker is stuck", quick: "Solving the equations as usual blows the small errors up into nonsense.", math: [`Attacker gets: ${guess.join(", ")}`, `Real secret: ${S.join(", ")}`],
          detail: ["Solving means multiplying and subtracting rows, and each operation enlarges the errors until they cover the full range from 0 to 96.", "Set the error size to 0 to see the attack succeed. This toy is small enough to break by guessing, but real sizes aren't."] },
        { title: "Encrypt one bit", quick: "Add up a random few public rows. To send a 1, also add 48, about half of 97.", math: [`Rows ${ROWS.map((r) => r + 1).join(", ")} added: u = (${u.join(", ")})`, `v = ${ROWS.map((r) => b[r]).join(" + ")} + ${bit.value} × 48 → ${v} (mod 97)`, `Send u and v`],
          detail: ["Bob needs only the public key. His random choice of rows hides the bit, and a different choice gives a different ciphertext each time."] },
        { title: "Decrypt with the secret", quick: "Subtract u × s. Only the small errors and the hidden bit are left.", math: [`u · s = ${us} → ${us % Q} (mod 97)`, `${v} − ${us % Q} → ${dec.left} (mod 97)`, `= ${bit.value} × 48 + leftover errors (${drift})`, `Bit: ${dec.bit}`],
          detail: ["The large parts cancel because Alice knows s. The leftover errors are small, so she just checks whether the result is nearer to 0 or to 48.", "Repeat this for 256 bits and you have delivered an AES key."] },
      ];
    });
  },
};
