import { glyph } from "./story";
import { el, rich } from "./ui";

interface Row { from: "browser" | "site" | "both"; locked?: boolean; title: string; message: string; browser: string; site: string; spy: string; why: string; simple: string; formal: string }

/** A simplified HTTPS connection (TLS 1.3), one message at a time. */
const ROWS: Row[] = [
  { from: "browser", title: "Your browser says hello", message: "A", browser: "Makes a throwaway secret", site: "", spy: "A", why: "Your browser starts the key agreement, normally with X25519 and often with ML-KEM alongside it.", simple: "It makes up a secret number, then uses it to make a second number, A. It sends only A, which anyone may see.", formal: "ClientHello: a random value, supported cipher suites, signature_algorithms, supported_groups and key_share entries. The hybrid group X25519MLKEM768 carries an X25519 value and an ML-KEM-768 encapsulation key together." },
  { from: "site", title: "The website answers", message: "B", browser: "", site: "Makes its own throwaway secret", spy: "A and B", why: "The site answers with its half. Nothing secret has been sent.", simple: "The website does the same and sends back B. Anyone can see A and B, and that's fine.", formal: "ServerHello: the chosen cipher suite, such as TLS_AES_128_GCM_SHA256, and the server's key_share. For the hybrid group this is an X25519 value and an ML-KEM ciphertext." },
  { from: "both", title: "Both work out the same key", message: "same key", browser: "Its secret + B = key", site: "Its secret + A = key", spy: "A and B, but not the key", why: "This is the Diffie–Hellman trick. SHA-256 then turns the shared secret into AES keys, and everything from here on is encrypted.", simple: "Both sides now work out the same key, without ever sending it. From here on, everything is scrambled.", formal: "Key schedule: HKDF-Extract mixes the shared secret in, and HKDF-Expand-Label derives separate traffic keys for each direction, bound to a hash of the transcript so far." },
  { from: "site", locked: true, title: "The website proves who it is", message: "ID", browser: "Checks the signature", site: "Signs with its private key", spy: "q7#Zk2!vR", why: "An RSA or ECDSA signature proves the site is really who it claims to be. Without this step, the spy could pretend to be the site.", simple: "The website shows its ID card and signs it, so you know it isn't an impostor.", formal: "EncryptedExtensions, Certificate, CertificateVerify and Finished. CertificateVerify signs the transcript hash, which ties the identity to this exact key exchange and defeats a person in the middle." },
  { from: "browser", locked: true, title: "Your browser asks for the page", message: "request", browser: "Encrypts with the key", site: "Decrypts with the key", spy: "m@9Lx$e4T", why: "AES or ChaCha20 protects the request, including the page you asked for, passwords and cookies. A spy can usually still see which website you're visiting.", simple: "Your browser asks for the page. The spy can tell which website you're on, but not what you do there.", formal: "The client's Finished message (an HMAC over the transcript), then application data. Each record uses authenticated encryption with a nonce made by XORing the sequence number into a fixed IV." },
  { from: "site", locked: true, title: "The page arrives", message: "page", browser: "Decrypts with the key", site: "Encrypts with the key", spy: "T0&hW^8cu", why: "The page comes back the same way. The whole exchange usually takes a fraction of a second.", simple: "The page arrives safely.", formal: "Application data, usually with a NewSessionTicket for resumption. A full handshake takes one round trip. Resumed 0-RTT data saves that trip, but it can be replayed and lacks forward secrecy." },
];

export function handshake(signal: AbortSignal): HTMLElement {
  const panel = el("section", "panel shake");
  const button = (cls: string, label: string, onClick: () => void) => {
    const b = el("button", cls, label) as HTMLButtonElement;
    b.addEventListener("click", onClick);
    return b;
  };

  const side = (cls: string, art: string, name: string) => {
    const box = el("div", `end ${cls}`);
    const disc = el("div", "disc");
    const key = el("span", "badge");
    key.append(glyph("key"));
    disc.append(glyph(art), key);
    const doing = el("p");
    box.append(disc, el("h3", "", name), doing);
    return { box, doing };
  };
  const browser = side("browser", "laptop", "Your browser");
  const site = side("site", "globe", "The website");
  const wire = el("div", "wire");
  const spy = el("div", "spy");
  const sees = el("b");
  const label = el("p", "", "A spy on the network sees ");
  label.append(sees);
  spy.append(glyph("spy"), label);
  const scene = el("div", "scene");
  scene.append(browser.box, wire, site.box, spy);
  const told = el("div", "told");
  told.setAttribute("aria-live", "polite");

  let at = 1;
  let timer = 0;
  const stop = () => {
    clearInterval(timer);
    timer = 0;
    play.textContent = "Play";
  };
  const go = (n: number) => {
    at = n;
    const row = ROWS[at - 1];
    scene.className = `scene from-${row.from}${at >= 3 ? " keyed" : ""}`;
    // A new element each time, so that the entrance motion plays again.
    const message = el("span", "message", row.message);
    if (row.from === "both") message.prepend(glyph("key"));
    else if (row.locked) message.prepend(glyph("shut"));
    wire.replaceChildren(message);
    browser.doing.textContent = row.browser;
    site.doing.textContent = row.site;
    sees.textContent = row.spy;
    sees.className = row.locked ? "noise" : "";
    const wired = rich("p", "adv on-wire", row.formal);
    wired.prepend(el("b", "", "On the wire: "));
    told.replaceChildren(el("p", "count", `Step ${at} of ${ROWS.length}`), el("h3", "", row.title), rich("p", "plain", row.simple), rich("p", "adv", row.why), wired);
    dots.forEach((dot, i) => {
      dot.classList.toggle("done", i + 1 < at);
      if (i + 1 === at) dot.setAttribute("aria-current", "step");
      else dot.removeAttribute("aria-current");
    });
    back.disabled = at === 1;
    next.textContent = at === ROWS.length ? "Start over" : "Next step";
  };
  const back = button("button quiet", "Back", () => (stop(), go(at - 1)));
  const next = button("button", "Next step", () => (stop(), go(at === ROWS.length ? 1 : at + 1)));
  const play = button("button quiet", "Play", () => {
    if (timer) return stop();
    if (at === ROWS.length) go(1);
    play.textContent = "Pause";
    timer = window.setInterval(() => {
      go(at + 1);
      if (at === ROWS.length) stop();
    }, 3500);
  });
  const dots = ROWS.map((row, i) => {
    const dot = button("", String(i + 1), () => (stop(), go(i + 1)));
    dot.dataset.tip = row.title;
    dot.setAttribute("aria-label", `Step ${i + 1}: ${row.title}`);
    return dot;
  });
  signal.addEventListener("abort", stop);

  const head = el("div", "shake-head");
  head.append(el("h2", "", "Watch a secure connection start"), play);
  const strip = el("div", "dots");
  strip.append(...dots);
  const bar = el("div", "bar");
  bar.append(back, strip, next);
  panel.append(head, bar, scene, told);
  go(1);
  return panel;
}
