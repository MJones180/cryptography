import { ACRONYMS, TERMS } from "./glossary";
import { handshake } from "./handshake";
import { strengthChart } from "./strength";
import { el, rich, table } from "./ui";

const OTHERS: [title: string, rows: string[][]][] = [
  ["Encrypting data, like AES", [
    ["ChaCha20-Poly1305", "Very common", "The main alternative to AES. Used in HTTPS, WireGuard and SSH, especially on devices without AES hardware."],
    ["3DES", "Retired", "DES run three times. NIST stopped allowing it for encryption after 2023. It lingers in old payment systems."],
    ["DES", "Broken", "The 1977 standard. Its 56-bit key can be found by trying them all."],
    ["RC4", "Broken", "Once common in Wi-Fi and HTTPS, and now banned there."],
    ["Blowfish and Twofish", "Rare", "Respected 1990s designs. AES took their place."],
    ["Camellia and Serpent", "Rare", "No serious breaks. Found in some disk encryption tools and national standards."],
    ["One-time pad", "Very rare", "Provably unbreakable, but the key must be truly random, as long as the message and never reused."],
  ]],
  ["Agreeing on keys and signing, like RSA and elliptic curves", [
    ["ECDSA and Ed25519", "Very common", "Signatures from elliptic curves. Ed25519, and ECDSA on P-256, are now being phased out. ECDSA on P-384 has a little longer."],
    ["ML-DSA (Dilithium)", "Growing", "The lattice signature standard, partner to ML-KEM."],
    ["DSA", "Retired", "An older signature standard. US agencies say to replace any that is left immediately."],
    ["ElGamal", "Rare", "Diffie–Hellman turned into encryption. Mostly seen in older PGP keys."],
    ["FN-DSA (Falcon)", "New", "A lattice signature chosen by NIST, with the final standard still pending. It has smaller output than ML-DSA, but is harder to implement safely."],
    ["HQC", "New", "Code-based key agreement, chosen in 2025 as a backup for ML-KEM. The final standard is still being written."],
    ["NTRU", "Uncommon", "A lattice design from the 1990s. OpenSSH has used a variant, sntrup761."],
    ["SIKE and Rainbow", "Broken", "Two quantum-safe candidates that were broken on ordinary computers in 2022."],
  ]],
  ["Hashing and passwords, like SHA-256", [
    ["HMAC", "Very common", "Combines a hash with a key to prove that a message wasn't altered."],
    ["Argon2, bcrypt and scrypt", "Very common", "Deliberately slow hashes for storing passwords."],
    ["SHA-3", "Moderate", "A different design from SHA-256, kept as an alternative. Used inside ML-KEM."],
    ["BLAKE2 and BLAKE3", "Moderate", "Very fast hashes, popular in file tools and WireGuard."],
    ["SHA-1", "Broken", "Two different files with the same hash were made in 2017. Still found in older Git repositories."],
    ["MD5", "Broken", "Collisions take seconds. Only fit for catching accidental damage."],
  ]],
  ["Special-purpose tools", [
    ["Zero-knowledge proofs", "Specialized", "Prove that you know something without revealing it. Mostly used in blockchains."],
    ["Homomorphic encryption", "Specialized", "Compute on data while it stays encrypted. Powerful, but slow."],
    ["Pairing-based (BLS)", "Specialized", "Merges many signatures into one. Used by Ethereum. US agencies now list pairing curves among the most vulnerable."],
  ]],
];

export function others(main: HTMLElement): void {
  main.replaceChildren(
    el("h1", "", "Other algorithms"),
    rich("p", "lead", "The eight in the menu cover the main ideas and nearly everything you use day to day. These are the other names you may come across, and how much each is used."),
  );
  for (const [title, rows] of OTHERS) {
    const card = el("section", "card");
    card.append(el("h2", "", title), table("others", rows, ["Name", "How common", "What it is"]));
    main.append(card);
  }
}

const NEEDS: [need: string, use: string, avoid: string, why: string, formal: string][] = [
  ["Store passwords", "Argon2id", "SHA-256 or MD5", "Password hashes should be slow, so that guessing is slow too.", "Argon2id is specified in RFC 9106. Its lower-memory option is 64 MiB, 3 passes and 4 lanes. Use a unique random 16-byte salt per password, store the parameters with the hash, and tune the cost to your hardware."],
  ["Encrypt files or messages with a shared key", "AES-256-GCM or ChaCha20-Poly1305", "AES in ECB mode", "Both choices also detect tampering. Each message needs a new one-time number, called a nonce.", "GCM takes a 96-bit nonce. With random nonces, stay below 2^32 messages per key (NIST SP 800-38D). XChaCha20-Poly1305 has a 192-bit nonce, so random ones are safe. Put headers in the associated data."],
  ["Connect to a server safely", "TLS 1.3 with ML-KEM turned on, through a standard library", "Designing your own protocol", "It already combines key agreement, signatures and encryption correctly.", "TLS 1.3 is RFC 8446. It allows only AEAD ciphers and forward-secret key exchange in full handshakes. Disable TLS 1.0 and 1.1, verify host names, and treat 0-RTT data as replayable."],
  ["Agree on a key with someone", "ML-KEM-768 together with X25519", "X25519 or P-256 alone", "Curves this size are being phased out on their own. Using both keeps you safe if either one is ever broken.", "Feed both shared secrets and the transcript into one KDF, as the X25519MLKEM768 group does. The result is secure if either part is. Neither side is authenticated until you add signatures or a MAC."],
  ["Sign a file or message", "ML-DSA-65, or ECDSA with P-384 until your tools support it", "New Ed25519 or P-256 keys", "US agencies said in December 2026 to move off the smaller curves. A plain hash isn't enough either, because anyone can recompute one.", "ML-DSA is FIPS 204. NIST deprecated Ed25519 and P-256 in December 2026 and disallows them for new signatures after 2027. P-384 is acceptable through 2028. With ECDSA, use deterministic or hedged nonces (RFC 6979), because reusing one reveals the key."],
  ["Check that a download is intact", "SHA-256", "MD5 or SHA-1", "Compare it with the hash published by the source. People can forge matching files for the older two.", "This needs second-preimage resistance only when the publisher is honest, and collision resistance when they might not be. A hash served next to the file proves integrity, not origin. For origin, check a signature."],
  ["Prove a message came from someone sharing your key", "HMAC with SHA-256", "Hashing the key and message together", "The shortcut can be extended by an attacker. HMAC was designed to prevent that.", "HMAC (RFC 2104, FIPS 198-1) is a PRF under mild assumptions on the compression function, and stays sound despite length extension. Use a random key of at least 32 bytes and compare tags in constant time."],
  ["Keep something secret for decades", "AES-256, with keys agreed using ML-KEM", "RSA or elliptic curves alone", "Data recorded today could be decrypted by a future quantum computer.", "The threat is recording now and decrypting later, so key agreement needs to change first. Use ML-KEM-768 or 1024 in a hybrid with X25519. Signatures only need to be safe at the time they are checked."],
];

export function choose(main: HTMLElement): void {
  const grid = el("div", "more");
  for (const [need, use, avoid, why, formal] of NEEDS) {
    const card = el("section", "card need");
    const dl = el("dl");
    for (const [label, value, cls] of [["✓ Use", use, "yes"], ["✗ Avoid", avoid, "no"]]) {
      const row = el("div", cls);
      row.append(el("dt", "", label), rich("dd", "", value));
      dl.append(row);
    }
    card.append(el("h2", "", need), dl, rich("p", "", why), rich("p", "formally adv", formal));
    grid.append(card);
  }
  const tip = el("section", "promo");
  tip.append(el("p", "", "Use a well-tested library, such as libsodium, and never write your own for real data. That includes the code in this project."));
  main.replaceChildren(
    el("h1", "", "Which one do I need?"),
    el("p", "lead", "Start from what you want to do. These are widely recommended choices for new projects."),
    grid, tip,
  );
}

/** [name, public key bytes, bytes sent, what is sent] */
const SIZES: [string, number, number, string][] = [
  ["X25519", 32, 32, "public value"],
  ["RSA-3072", 384, 384, "ciphertext or signature"],
  ["DH-3072", 384, 384, "public value"],
  ["ML-KEM-512", 800, 768, "ciphertext"],
  ["SLH-DSA-128s", 32, 7856, "signature"],
  ["McEliece 348864", 261120, 96, "ciphertext"],
];

function sizeChart(): HTMLElement {
  const card = el("section", "panel play-card sizes");
  const TOP = 6;
  const left = (bytes: number) => `${((Math.log10(bytes) - 1) / (TOP - 1)) * 100}%`;
  const legend = el("p", "swatches");
  legend.append(el("span", "public", "Public key"), el("span", "result", "Message sent (ciphertext, signature or public value)"));
  const plot = el("div", "dotplot");
  for (const [name, key, sent, what] of SIZES) {
    const track = el("div", "track");
    const gap = el("b");
    const [near, far] = [Math.min(key, sent), Math.max(key, sent)];
    gap.style.left = left(near);
    gap.style.width = `calc(${left(far)} - ${left(near)})`;
    track.append(gap);
    for (const [cls, bytes, label] of [["public", key, "public key"], ["result", sent, what]] as const) {
      const mark = el("i", cls);
      mark.style.left = left(bytes);
      mark.dataset.tip = `${name} ${label}: ${bytes.toLocaleString("en-US")} bytes`;
      track.append(mark);
    }
    const values = key === sent ? `${key.toLocaleString("en-US")} bytes each` : `key ${key.toLocaleString("en-US")}, sent ${sent.toLocaleString("en-US")} bytes`;
    const label = el("div");
    label.append(el("b", "", name), el("small", "", values));
    plot.append(label, track);
  }
  const ticks = el("div", "ticks");
  for (let p = 1; p <= TOP; p++) {
    const t = el("span", "", ["10", "100", "1 KB", "10 KB", "100 KB", "1 MB"][p - 1]);
    t.style.left = left(10 ** p);
    ticks.append(t);
  }
  plot.append(el("div"), ticks);
  card.append(el("h2", "", "How many bytes each one needs"), el("p", "", "Farther right is bigger. Each vertical line is 10 times more than the one before it."), legend, plot);
  return card;
}

export function compare(main: HTMLElement, signal: AbortSignal): void {
  const strength = strengthChart(signal);
  const card = el("section", "card");
  card.append(table("", [
    ["RSA-3072", "Encryption, signatures", "Factoring", "384 bytes", "384 bytes", "✗ Broken"],
    ["DH-3072", "Key agreement", "Discrete logarithm", "384 bytes", "384 bytes", "✗ Broken"],
    ["X25519 (curve)", "Key agreement", "Curve discrete logarithm", "32 bytes", "32 bytes", "✗ Broken"],
    ["ML-KEM-512", "Key agreement", "Lattices", "800 bytes", "768 bytes", "✓ Believed safe"],
    ["McEliece 348864", "Key agreement", "Error-correcting codes", "261,120 bytes", "96 bytes", "✓ Believed safe"],
    ["SLH-DSA-128s", "Signatures", "Hash functions", "32 bytes", "7,856 bytes", "✓ Believed safe"],
    ["AES-128", "Encrypting data", "Scrambling", "None (16-byte shared key)", "Message plus a tag", "✓ Holds up"],
    ["SHA-256", "Fingerprints", "Scrambling", "None", "32-byte hash", "✓ Holds up"],
  ], ["Scheme", "Job", "Relies on", "Public key", "What gets sent", "Quantum computer"]));
  main.replaceChildren(
    el("h1", "", "Side by side"),
    rich("p", "lead", "All of these are about equally strong today: 128-bit security, meaning roughly 2^128 steps to break with the best published attacks. US agencies now advise moving off curves of this size, such as X25519. The quantum-safe options take up more space: either the key or what gets sent is bigger."),
    strength, sizeChart(), card,
  );
}

const JOBS = [
  ["1. Agree on a key", "Your browser and the site have never met, and anyone could be listening. They create a shared secret in the open.", [["elliptic-curves", "Elliptic curves"], ["diffie-hellman", "Diffie–Hellman"], ["lattices", "Lattices"]]],
  ["2. Prove who's there", "The site signs the conversation with its private key. Your browser checks the signature, so an impostor can't step in.", [["rsa", "RSA"], ["elliptic-curves", "Elliptic curves"], ["hash-signatures", "Hash-based"]]],
  ["3. Encrypt the data", "Now both sides hold the same key. A fast cipher protects the pages, passwords and pictures.", [["aes", "AES"]]],
  ["4. Fingerprint everything", "Hashes run through all of it: they shorten what gets signed and turn the shared secret into keys.", [["sha-256", "SHA-256"]]],
] as const;

export function start(main: HTMLElement, signal: AbortSignal): void {
  const grid = el("div", "jobs");
  for (const [title, body, links] of JOBS) {
    const card = el("section", "card");
    const row = el("p", "links");
    row.append(...links.map(([id, name]) => {
      const a = el("a", "button", name) as HTMLAnchorElement;
      a.href = `#${id}`;
      return a;
    }));
    card.append(el("h2", "", title), rich("p", "", body), row);
    grid.append(card);
  }
  const levels = el("section", "card");
  levels.append(el("h2", "", "Read it at your level"), rich("p", "", "Every algorithm is explained twice. Simple uses everyday words and no math. Advanced has the full working, formal definitions, known attacks and real parameters. Switch at the top of any page, or on any single step."));
  const tip = el("section", "promo");
  tip.append(el("p", "", "The big idea behind public keys: some things are easy to do and very hard to undo. Each algorithm picks a different one."));
  main.replaceChildren(
    el("h1", "", "How cryptography fits together"),
    rich("p", "lead", "No single algorithm does everything. Each time you open an https:// page, several of them work as a team, in about this order."),
    handshake(signal), levels, el("h2", "", "The four jobs"), grid, tip,
  );
}

export function glossary(main: HTMLElement): void {
  const section = (title: string, entries: Record<string, string>, head: string[]) => {
    const card = el("section", "card");
    card.append(el("h2", "", title), table("terms", Object.entries(entries).sort(([a], [b]) => a.localeCompare(b)), head));
    return card;
  };
  main.replaceChildren(
    el("h1", "", "Glossary"),
    el("p", "lead", "Every short name and technical word used here. On other pages, hover over or tap an underlined short name to see what it stands for."),
    section("Short names", ACRONYMS, ["Name", "Stands for"]),
    section("Words", TERMS, ["Word", "Meaning"]),
  );
}
