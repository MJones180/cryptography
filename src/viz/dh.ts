import { primitiveRoot } from "../crypto/dh";
import { modPow, powSteps, sup } from "../crypto/math";
import { level } from "../level";
import { hue, mix, YELLOW } from "../paint";
import { pots, type Pot } from "../simple";
import { dot, line, select, slider, svg, tag, text, whoKnows, type Viz } from "../ui";

export const dh: Viz = {
  id: "diffie-hellman",
  name: "Diffie–Hellman",
  full: "Also written DH, after Whitfield Diffie and Martin Hellman",
  group: "Used everywhere",
  job: "Agreeing on a key",
  quick: "Two people who have never met agree on a secret key while everyone listens. Each mixes a private number into a shared public one and swaps the results. Both can finish the mix and reach the same key; a listener can't.",
  facts: {
    used: "Yes, this one is big: almost every HTTPS connection, SSH login and WhatsApp or Signal chat uses it. You rarely see the name because the modern form runs on elliptic curves and is called ECDH or X25519.",
    lock: "The discrete logarithm: given g, p and gᵃ mod p, find a.",
    quantum: "Broken by a large quantum computer.",
  },
  more: [
    { title: "Why it is a big deal", text: "Before 1976, two people needed a safe way to share a key before they could talk secretly. Whitfield Diffie and Martin Hellman published a way around that, and it opened up public-key cryptography. RSA followed a year later." },
    { title: "What about the original version?", text: "The version here, with plain numbers and a prime, still exists in some VPNs and older servers but needs 384-byte values. The elliptic curve version does the same job with 32 bytes, so it took over." },
    { title: "What it doesn't do", text: "It doesn't tell you who you're talking to. An attacker in the middle could run it with each side separately. That's why it is paired with a signature, such as RSA or ECDSA." },
    { title: "Forward secrecy", text: "Fresh secrets are made for each connection and then thrown away. Someone who records your traffic and steals the server's long-term key later still can't read it." },
  ],
  mount(ctx) {
    const prime = select(ctx, "Public prime p", { "23": "23", "47": "47", "101": "101", "199": "199" }, "101", () => {
      a.setMax(+prime.value - 2);
      b.setMax(+prime.value - 2);
      redraw();
    });
    const a = slider(ctx, { label: "Alice's secret a", min: 1, max: 99, value: 17 }, () => redraw());
    const b = slider(ctx, { label: "Bob's secret b", min: 1, max: 99, value: 72 }, () => redraw());

    const redraw = ctx.onDraw((w) => {
      const at = ctx.step;
      a.show(at >= 2 && at !== 6);
      b.show(at >= 3 && at !== 6);
      const p = +prime.value;
      const g = primitiveRoot(p);
      const [av, bv] = [a.value, b.value];
      const [A, B] = [modPow(g, av, p), modPow(g, bv, p)];
      const S = modPow(B, av, p);
      const sx = ((av * bv - 1) % (p - 1)) + 1;
      const h = Math.min(Math.max(w * 0.8, 320), 500);
      const [l, r, t, bot] = [44, w - 14, 30, h - 48];
      const X = (v: number) => l + (v / p) * (r - l);
      const Y = (v: number) => bot - (v / p) * (bot - t);
      const simply = level() === "simple";
      prime.show(!simply);
      let s = line(l, bot, r, bot, "axis") + line(l, t, l, bot, "axis");
      for (const f of [0.25, 0.5, 0.75, 1]) {
        const v = Math.round((p - 1) * f);
        s += text(X(v), bot + 19, v, "muted") + text(l - 8, Y(v) + 4, v, "muted", "end") + line(l, Y(v), r, Y(v), "grid");
      }
      s += text((l + r) / 2, h - 6, "secret number x", "muted") + text(l, 16, `result of ${g} to the power x, mod ${p}`, "muted", "start");
      for (let x = 1; x < p; x++) s += dot(X(x), Y(modPow(g, x, p)), 4, "node", `${g}${sup(x)} mod ${p} = ${modPow(g, x, p)}`);

      const up = (x: number, v: number) => line(X(x), bot, X(x), Y(v), "drop secret");
      const across = (x: number, v: number) => line(l, Y(v), X(x), Y(v), "drop public");
      if (at === 6) {
        for (const [v, name] of [[A, "A"], [B, "B"]] as const)
          s += line(l, Y(v), r, Y(v), "drop public") + tag(r - 60, Y(v), `${name} = ${v}, but which dot?`, w);
      } else {
        if (at >= 2) s += up(av, A) + across(av, A) + dot(X(av), Y(A), 9, "fill public");
        if (at >= 3) s += up(bv, B) + across(bv, B) + dot(X(bv), Y(B), 9, "fill public");
        if (at >= 5) s += dot(X(sx), Y(S), 10, "fill result");
        if (at >= 2) s += tag(X(av), Y(A), `Alice's A = ${A}`, w);
        if (at >= 3) s += tag(X(bv), Y(B), `Bob's B = ${B}`, w);
        if (at >= 5) s += tag(X(sx), Y(S), `shared key ${S}`, w, Y(S) < bot - 40);
      }
      if (simply) {
        // Secret numbers become blues and purples, far from yellow, so that the spy's extra yellow shows.
        const [ca, cb] = [av, bv].map((v) => hue(150 + (v / p) * 180));
        const [ma, mb] = [mix([YELLOW, 1], [ca, 1]), mix([YELLOW, 1], [cb, 1])];
        const shared = mix([YELLOW, 1], [ca, 1], [cb, 1]);
        const own = (from: number, who: string, secret: Pot[1], mixed: Pot[1]): Pot[] => at < from ? [] : [
          [`${who} secret`, secret],
          ...(at < 4 ? [[`yellow + ${who} secret`, mixed] as Pot] : []),
          ...(at >= 5 ? [["the shared key", shared] as Pot] : []),
        ];
        ctx.stage.replaceChildren(pots(own(2, "her", ca, ma), [
          ["shared yellow", YELLOW],
          ...(at >= 4 ? [["Alice's mix", ma], ["Bob's mix", mb]] as Pot[] : []),
          ...(at === 6 ? [["spy stirs both: wrong color", mix([ma, 1], [mb, 1])] as Pot] : []),
        ], own(3, "his", cb, mb)));
      } else ctx.stage.innerHTML = svg(w, h, `Powers of ${g} modulo ${p}`, s);
      const keeps = (from: number, secret: string, value: string) => [
        ...(at >= from ? [secret, ...(at < 4 ? [value] : [])] : []),
        ...(at >= 5 ? [`key = ${S}`] : []),
      ];
      if (!simply) ctx.stage.append(whoKnows(
        keeps(2, `a = ${av}`, `A = ${A}`),
        [`p = ${p}`, `g = ${g}`, ...(at >= 4 ? [`A = ${A}`, `B = ${B}`] : [])],
        keeps(3, `b = ${bv}`, `B = ${B}`),
        at === 4,
      ));

      return [
        { title: "Agree on two public numbers", quick: "Everyone, including spies, may know these.", math: [`p = ${p} (a prime),  g = ${g} (the starting number)`],
          detail: [`All results will be remainders after dividing by p, written “mod ${p}”. For example, ${p + 5} mod ${p} = 5.`, `Each dot is one possible secret number (across) and its public result (up). ${g} was chosen because its powers reach every value from 1 to ${p - 1}. Notice how random the dots look: that's the point.`] },
        { title: "Alice picks a secret and mixes it in", quick: "She raises g to her secret power and keeps the remainder.", math: [`a = ${av} (secret)`, `A = ${g}${sup(av)} mod ${p} = ${A}`, ...powSteps(g, av, p)],
          detail: ["Following the picture: start at Alice's secret on the bottom, go up to the dot, then across to read the result.", "Squaring repeatedly makes this quick even when the secret has hundreds of digits."] },
        { title: "Bob does the same", quick: "He uses his own secret with the same public numbers.", math: [`b = ${bv} (secret)`, `B = ${g}${sup(bv)} mod ${p} = ${B}`, ...powSteps(g, bv, p)],
          detail: ["Alice and Bob don't know each other's secret, and they never will."] },
        { title: "Swap the results in the open", quick: `Alice sends ${A}. Bob sends ${B}. The secrets stay home.`, math: [`Alice → Bob: A = ${A}`, `Bob → Alice: B = ${B}`],
          detail: ["Anybody on the network can copy these two numbers. The orange lines in the picture are what they can't see."] },
        { title: "Each finishes the mix", quick: "Each raises the number they received to their own secret. Both get the same key.", math: [`Alice: B to the power a = ${B}${sup(av)} mod ${p} = ${S}`, `Bob: A to the power b = ${A}${sup(bv)} mod ${p} = ${modPow(A, bv, p)}`],
          detail: [`It works because the order of the powers doesn't matter: (gᵇ)ᵃ and (gᵃ)ᵇ are both g to the power a × b.`, "In practice this number is run through a hash to make an AES key, and AES encrypts everything after that."] },
        { title: "See why a spy is stuck", quick: "The spy knows A and B, but needs one of the secrets.", math: [`${g} to the power ? mod ${p} = ${A}`, "Multiplying A × B gives g to the power a + b, not a × b, so that doesn't help"],
          detail: [`The spy knows the height of the dot but not its position. With ${p - 1} dots you can check them all. With a real prime of 617 digits or more, you can't.`, "This is called the discrete logarithm problem. It plays the role that factoring plays in RSA."] },
      ];
    });
  },
};
