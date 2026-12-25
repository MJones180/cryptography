import { lamportPublic, lamportSecrets, lamportSign, lamportVerify } from "../crypto/lamport";
import { authPath, climb, merkleTree } from "../crypto/merkle";
import { sha256, toHex, utf8 } from "../crypto/sha256";
import { level } from "../level";
import { envelopes, mosaic } from "../simple";
import { checkbox, dot, el, line, select, showField, slider, svg, text, type Viz } from "../ui";

const SECRETS = lamportSecrets(4);
const PUBLIC = lamportPublic(SECRETS);
const LEAVES = Array.from({ length: 8 }, (_, i) => utf8(`one-time public key ${i + 1}`));
const TREE = merkleTree(LEAVES);
const short = (b: Uint8Array) => toHex(b.slice(0, 2));

const million = sha256(utf8("a".repeat(1e6)));

export const merkle: Viz = {
  id: "hash-signatures",
  name: "Hash-based signatures",
  full: "SLH-DSA, short for Stateless Hash-Based Digital Signature Algorithm",
  group: "Less common",
  job: "Quantum-safe signatures",
  ownColors: { simple: [8, 9], advanced: [4, 5, 6, 8, 9] },
  quick: "A hash is a short fingerprint of some data. Publish the hashes of some secret values. To sign, reveal the secrets that match your message, and anyone can hash them and check. Each set works only once, so a tree of hashes bundles many sets under one short public key.",
  facts: {
    used: "Uncommon, mainly for signing firmware. The hash tree on its own is everywhere: Bitcoin, Git and web certificate logs.",
    lock: "One-way hashing: given a hash, find an input that produces it.",
    quantum: "Believed safe, and the most cautious option.",
  },
  more: [
    { title: "The names you'll see", text: "SLH-DSA (once SPHINCS+) is the general-purpose standard. LMS and XMSS are smaller, but the signer must never reuse a key and has to keep track." },
    { title: "What it costs", text: "Size and speed. An SLH-DSA signature is at least 7,856 bytes, against 64 for an elliptic curve signature." },
    { title: "Why people trust it", text: "RSA, curves and lattices each rely on a particular math problem staying hard. This relies only on the hash function, which nearly every other signature scheme needs anyway." },
    { title: "What the real ones improve", text: "The pairs in steps 1 to 5 are Lamport's 1979 design. Modern schemes use hash chains instead, which make signatures several times smaller." },
  ],
  mount(ctx) {
    const options: Record<string, string> = Object.fromEntries(Array.from({ length: 16 }, (_, v) => {
      const s = v.toString(2).padStart(4, "0");
      return [`m${s}`, `${s} (${[...s].map((c) => (+c ? "yes" : "no")).join(", ")})`];
    }));
    const msg = select(ctx, "Message (4 bits)", options, "m1011", () => redraw());
    const pick = slider(ctx, { label: "Key used for this message", min: 1, max: 8, value: 3 }, () => redraw());
    const forged = checkbox(ctx, "Swap in a forged key", false, () => redraw());

    /** The same pairs as envelopes, for the simple level. */
    const sealed = (bits: number[], show: "secrets" | "public" | "sign" | "verify" | "reuse") =>
      ctx.stage.replaceChildren(envelopes([1, 0].map((v) => [v ? "yes" : "no", bits.map((bit, i) => {
        const open = show !== "secrets" && show !== "public" && (bit === v || (show === "reuse" && i === 0));
        return { open, print: show === "secrets" ? undefined : PUBLIC[i][v], ok: show === "verify" && open, again: show === "reuse" && i === 0 && bit !== v };
      })])));

    /** Two rows of boxes per message bit: the secret and its hash, for bit value 0 and 1. */
    const pairs = (bits: number[], show: "secrets" | "public" | "sign" | "verify" | "reuse") => {
      const box = el("div", "pairs");
      const cell = (cls: string, value: string) => el("span", cls, value);
      for (const v of [0, 1]) {
        box.append(el("b", "", `for ${v}`));
        bits.forEach((bit, i) => {
          const used = bit === v;
          const other = [1 - bits[0], ...bits.slice(1)][i] === v;
          const open = show === "secrets" || show === "public" || used || (show === "reuse" && other);
          const col = el("div", show === "reuse" && open && !used ? "again" : "");
          col.append(cell(open ? "secret" : "hidden", open ? short(SECRETS[i][v]) : "hidden"));
          if (show !== "secrets") col.append(el("i", "", "↓ hash"), cell(show === "verify" && used ? "result" : "public", short(PUBLIC[i][v])));
          box.append(col);
        });
      }
      ctx.stage.replaceChildren(box);
    };

    const drawTree = (w: number, showPath: boolean, idx: number, up: Uint8Array[], verify: boolean) => {
      const h = Math.min(Math.max(w * 0.7, 340), 460);
      const [bw, bh] = [Math.min(w / 8 - 5, 70), 38];
      const X = (lvl: number, i: number) => ((i + 0.5) * w) / (8 >> lvl);
      const Y = (lvl: number) => h - 52 - (lvl * (h - 116)) / 3;
      const on = (l: number, i: number) => showPath && (verify || l === 0) && idx >> l === i;
      const sib = (l: number, i: number) => showPath && l < 3 && (idx >> l) === (i ^ 1);
      const simple = level() === "simple";
      let s = "";
      TREE.slice(0, 3).forEach((level, l) => level.forEach((_, i) => {
        s += line(X(l, i), Y(l), X(l + 1, i >> 1), Y(l + 1), on(l, i) && verify ? "stroke result" : sib(l, i) && verify ? "stroke public" : "axis");
      }));
      TREE.forEach((level, l) => level.forEach((hash, i) => {
        const [x, y] = [X(l, i), Y(l)];
        const cls = on(l, i) ? "fill result" : sib(l, i) || (!showPath && l === 3) ? "fill public" : "bit";
        if (simple) s += dot(x, y, 17, on(l, i) && l === 3 && short(up[3]) !== short(hash) ? "fill secret" : cls);
        else s += `<rect x="${x - bw / 2}" y="${y - bh / 2}" width="${bw}" height="${bh}" rx="10" class="${cls}"/>` + text(x, y + 5, short(on(l, i) ? up[l] : hash), `mono ${cls === "bit" ? "" : "on"}`);
        if (!l) s += text(x, y + 40, w < 480 ? i + 1 : `${simple ? "set" : "key"} ${i + 1}`, "muted");
      }));
      const root = short(TREE[3][0]);
      const ok = short(up[3]) === root;
      if (simple) s += text(w / 2, 24, !verify ? "the published top" : ok ? "✓ reached the published top" : "✗ ended somewhere else", "tag");
      else s += text(w / 2, 24, !verify ? `public key: ${root}` : ok ? `✓ matches the public key ${root}` : `✗ the public key is ${root}`, "tag");
      ctx.stage.innerHTML = svg(w, h, "Tree of hashes", s);
    };

    const redraw = ctx.onDraw((w) => {
      const at = ctx.step;
      msg.show(at >= 4 && at <= 6);
      pick.show(at >= 8);
      showField(forged, at === 9);
      const bits = [...msg.value.slice(1)].map(Number);
      const sig = lamportSign(SECRETS, bits);
      const valid = lamportVerify(PUBLIC, bits, sig);
      const idx = pick.value - 1;
      const path = authPath(TREE, idx);
      const up = climb(forged.checked && at === 9 ? utf8("forged key") : LEAVES[idx], idx, path);
      const accepted = toHex(up[3]) === toHex(TREE[3][0]);
      const other = [1 - bits[0], ...bits.slice(1)];

      if (at === 1) {
        const box = el("div", "oneway");
        box.append(el("b", "", "Input"), el("i"), el("b", "", "Fingerprint"));
        for (const [name, hash] of [["cat", sha256(utf8("cat"))], ["cats", sha256(utf8("cats"))], ["Cat", sha256(utf8("Cat"))], ["a million a's", million]] as const)
          box.append(el("span", "", name), el("i", "", "→"), level() === "simple" ? mosaic([...hash.slice(0, 8)], 8) : el("span", "public", toHex(hash).slice(0, 12) + "…"));
        ctx.stage.replaceChildren(box);
      }
      if (at >= 2 && at <= 6) (level() === "simple" ? sealed : pairs)(bits, (["secrets", "public", "sign", "verify", "reuse"] as const)[at - 2]);
      if (at >= 7) drawTree(w, at >= 8, idx, up, at === 9);

      return [
        { title: "Know the one tool", quick: "A hash turns any input into a fixed-size fingerprint, and can't be run backwards.", math: [`hash(“cat”) = ${toHex(sha256(utf8("cat"))).slice(0, 16)}…`],
          detail: ["This page uses SHA-256, which has its own page. The boxes show only the first four hex digits of each value."] },
        { title: "Make pairs of secrets", quick: "For each message bit, create two random values: one for “0” and one for “1”.", math: SECRETS.map((pair, i) => `Bit ${i + 1}: ${short(pair[0])} for 0, ${short(pair[1])} for 1`),
          detail: ["Our message has 4 bits, so that's 8 secrets. Real schemes first hash the message to 256 bits, which would need 512 secrets."] },
        { title: "Publish their hashes", quick: "The bottom boxes are the public key. They reveal nothing about the secrets above them.", math: PUBLIC.map((pair, i) => `Bit ${i + 1}: ${short(pair[0])} and ${short(pair[1])}`),
          detail: ["Everyone gets the hashes in advance, so the signer can't change the secrets later."] },
        { title: "Sign by revealing half", quick: "For every bit, reveal the secret that matches its value. Keep the other hidden.", math: bits.map((b, i) => `Bit ${i + 1} is ${b} → reveal ${short(sig[i])}`),
          detail: ["The revealed values are the signature. Only the signer could have known them."] },
        { title: "Verify by hashing", quick: "Hash each revealed secret and compare it with the public key.", math: bits.map((b, i) => `hash(${short(sig[i])}) = ${short(sha256(sig[i]))}, public key says ${short(PUBLIC[i][b])} ✓`).concat(valid ? "Signature accepted" : "Signature rejected"),
          detail: ["To forge a different message, an attacker would need a secret that was never revealed. That means running the hash backwards."] },
        { title: "Never reuse a key", quick: "A second signature reveals more secrets, and an attacker can mix and match.", math: [`Signed ${bits.join("")} and then ${other.join("")}`, "Both secrets for bit 1 are now public"],
          detail: ["After two different messages, some pairs are fully exposed. Anyone can then sign new messages by combining the pieces. So each key signs exactly once."] },
        { title: "Bundle many keys in a tree", quick: "Hash the keys in pairs, then hash those results in pairs, up to a single value.", math: [`hash(${short(TREE[0][0])} + ${short(TREE[0][1])}) = ${short(TREE[1][0])}`, `… up to the root ${short(TREE[3][0])}`],
          detail: ["Publishing a new public key for every message would be impractical. With the tree, one root stands for all 8 keys. Changing any key would change the root.", "This is called a Merkle tree, after Ralph Merkle."] },
        { title: "Prove a key belongs", quick: "Send the key along with one neighbor from each level.", math: [`Key ${idx + 1}, plus ${path.map(short).join(", ")}`],
          detail: ["Only 3 extra hashes are needed for 8 keys. For a million keys it would be 20, because each level halves what is left."] },
        { title: "Climb to the root", quick: "The verifier hashes upward and checks the top against the public key.", math: [up.map(short).join(" → "), accepted ? "✓ Reached the public root: key accepted" : "✗ Wrong root: key rejected"],
          detail: ["At each level, combine what you have with the neighbor and hash. Tick “Swap in a forged key” to see every value above it change."] },
      ];
    });
  },
};
