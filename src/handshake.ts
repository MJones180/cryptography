import { icon } from "./icons";
import { el, rich } from "./ui";

interface Row { from: "browser" | "site" | "both"; locked?: boolean; message: string; browser: string; site: string; spy: string; why: string }

/** A simplified HTTPS connection (TLS 1.3), one message at a time. */
const ROWS: Row[] = [
  { from: "browser", message: "Hello, my public value is A", browser: "Makes a throwaway secret", site: "", spy: "Sees A", why: "Your browser starts the key agreement, normally with X25519 and often with ML-KEM alongside it." },
  { from: "site", message: "Hello, mine is B", browser: "", site: "Makes its own throwaway secret", spy: "Sees B", why: "The site answers with its half. Nothing secret has been sent." },
  { from: "both", message: "Both work out the same key", browser: "Its secret + B = key", site: "Its secret + A = key", spy: "Has A and B, but can't get the key", why: "This is the Diffie–Hellman trick. SHA-256 then turns the shared secret into AES keys, and everything from here on is encrypted." },
  { from: "site", locked: true, message: "Certificate and signature", browser: "Checks the signature", site: "Signs with its private key", spy: "Sees scrambled bytes", why: "An RSA or ECDSA signature proves the site is really who it claims to be. Without this step, the spy could pretend to be the site." },
  { from: "browser", locked: true, message: "Please send my page", browser: "Encrypts with the key", site: "Decrypts with the key", spy: "Sees scrambled bytes", why: "AES or ChaCha20 protects the request, including the page address, passwords and cookies." },
  { from: "site", locked: true, message: "Here is your page", browser: "Decrypts with the key", site: "Encrypts with the key", spy: "Sees scrambled bytes", why: "The page comes back the same way. The whole exchange usually takes a fraction of a second." },
];

export function handshake(signal: AbortSignal): HTMLElement {
  const panel = el("section", "panel shake");
  const head = el("div", "lanes heads");
  head.append(el("h3", "", "Your browser"), el("h3", "", "The network, with a spy"), el("h3", "", "The website"));
  const list = el("div", "rows");
  const why = el("p", "why");
  why.setAttribute("aria-live", "polite");
  const rows = ROWS.map((r) => {
    const row = el("div", `lanes ${r.from}`);
    const mid = el("div", "wire");
    const message = el("p", "message", r.message);
    if (r.locked) message.prepend(icon("rsa"));
    mid.append(message, el("p", "spy", `Spy: ${r.spy}`));
    row.append(el("p", r.browser ? "act" : "", r.browser), mid, el("p", r.site ? "act" : "", r.site));
    list.append(row);
    return row;
  });

  let at = 1;
  let timer = 0;
  const button = (cls: string, label: string, onClick: () => void) => {
    const b = el("button", cls, label) as HTMLButtonElement;
    b.addEventListener("click", onClick);
    return b;
  };
  const stop = () => {
    clearInterval(timer);
    timer = 0;
    play.textContent = "Play";
  };
  const go = (n: number) => {
    at = n;
    rows.forEach((row, i) => {
      row.classList.toggle("later", i >= at);
      row.classList.toggle("now-row", i === at - 1);
    });
    why.replaceChildren(el("b", "", `${at} of ${ROWS.length}. `), rich("span", "", ROWS[at - 1].why));
    back.disabled = at === 1;
    next.disabled = at === ROWS.length;
  };
  const back = button("button quiet", "Back", () => (stop(), go(at - 1)));
  const next = button("button", "Next", () => (stop(), go(at + 1)));
  const play = button("button", "Play", () => {
    if (timer) return stop();
    if (at === ROWS.length) go(1);
    play.textContent = "Pause";
    timer = window.setInterval(() => {
      go(at + 1);
      if (at === ROWS.length) stop();
    }, 3500);
  });
  signal.addEventListener("abort", stop);
  const bar = el("div", "actions");
  bar.append(back, play, next);
  panel.append(el("h2", "", "Watch a secure connection start"), head, list, why, bar);
  go(1);
  return panel;
}
