import { ACRONYMS, TERMS } from "./glossary";
import { el, rich, table } from "./ui";

const OTHERS: [title: string, rows: string[][]][] = [
  ["Encrypting data, like AES", [
    ["ChaCha20-Poly1305", "Very common", "The main alternative to AES. Used in HTTPS, WireGuard and SSH, especially on devices without AES hardware."],
    ["3DES", "Being retired", "DES run three times. Lingers in old payment systems."],
    ["DES", "Broken", "The 1977 standard. Its 56-bit key can be found by trying them all."],
    ["RC4", "Broken", "Once common in Wi-Fi and HTTPS, and now banned there."],
    ["Blowfish and Twofish", "Rare", "Respected 1990s designs. AES took their place."],
    ["Camellia and Serpent", "Rare", "No serious breaks. Found in some disk encryption tools and national standards."],
    ["One-time pad", "Very rare", "Provably unbreakable, but the key must be truly random, as long as the message and never reused."],
  ]],
  ["Agreeing on keys and signing, like RSA and elliptic curves", [
    ["ECDSA and Ed25519", "Very common", "Signatures from elliptic curves. They use the same hops as the elliptic curve page."],
    ["ML-DSA (Dilithium)", "Growing", "The lattice signature standard, partner to ML-KEM."],
    ["DSA", "Retired", "An older signature standard, replaced by ECDSA and Ed25519."],
    ["ElGamal", "Rare", "Diffie–Hellman turned into encryption. Mostly seen in older PGP keys."],
    ["FN-DSA (Falcon)", "New", "A lattice signature with smaller output than ML-DSA, but harder to implement safely."],
    ["HQC", "New", "Code-based key agreement, chosen in 2025 as a backup for ML-KEM."],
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
    ["Pairing-based (BLS)", "Specialized", "Merges many signatures into one. Used by Ethereum."],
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

export function compare(main: HTMLElement): void {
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
  ], ["Scheme", "Job", "Rests on", "Public key", "What gets sent", "Quantum computer"]));
  main.replaceChildren(
    el("h1", "", "Side by side"),
    rich("p", "lead", "All of these offer roughly 128-bit security. The quantum-safe options cost bytes: the key, the message or the signature gets bigger."),
    card,
  );
}

const JOBS = [
  ["1. Agree on a key", "Your browser and the site have never met, and anyone could be listening. They create a shared secret in the open.", [["elliptic-curves", "Elliptic curves"], ["diffie-hellman", "Diffie–Hellman"], ["lattices", "Lattices"]]],
  ["2. Prove who's there", "The site signs the conversation with its private key. Your browser checks the signature, so an impostor can't step in.", [["rsa", "RSA"], ["elliptic-curves", "Elliptic curves"], ["hash-signatures", "Hash-based"]]],
  ["3. Encrypt the data", "Now both sides hold the same key. A fast cipher protects the pages, passwords and pictures.", [["aes", "AES"]]],
  ["4. Fingerprint everything", "Hashes run through all of it: they shorten what gets signed and turn the shared secret into keys.", [["sha-256", "SHA-256"]]],
] as const;

export function start(main: HTMLElement): void {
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
  const tip = el("section", "promo");
  tip.append(el("p", "", "The big idea behind public keys: some things are easy to do and very hard to undo. Each algorithm picks a different one."));
  main.replaceChildren(
    el("h1", "", "How cryptography fits together"),
    rich("p", "lead", "No single algorithm does everything. Each time you open an https:// page, several of them work as a team, in about this order."),
    grid, tip,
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
