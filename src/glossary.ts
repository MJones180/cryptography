/** Every short name used in the app. `rich` text marks these, and each page lists the ones it uses. */
export const ACRONYMS: Record<string, string> = {
  "3DES": "Triple Data Encryption Standard",
  AEAD: "Authenticated Encryption with Associated Data: hides a message and detects tampering",
  AES: "Advanced Encryption Standard",
  BKZ: "Block Korkine–Zolotarev, a method for finding shorter lattice vectors",
  BLS: "Boneh–Lynn–Shacham, its three inventors",
  CDH: "Computational Diffie–Hellman problem: compute the shared key from the public values",
  CRT: "Chinese Remainder Theorem",
  CTR: "Counter mode",
  CVP: "Closest Vector Problem",
  DDH: "Decisional Diffie–Hellman problem: tell the shared key from a random value",
  DES: "Data Encryption Standard",
  DH: "Diffie–Hellman, its two inventors",
  DLP: "Discrete Logarithm Problem",
  DSA: "Digital Signature Algorithm",
  ECB: "Electronic Codebook mode",
  ECC: "Elliptic Curve Cryptography",
  ECDH: "Elliptic Curve Diffie–Hellman",
  ECDLP: "Elliptic Curve Discrete Logarithm Problem",
  ECDSA: "Elliptic Curve Digital Signature Algorithm",
  Ed25519: "Signatures on an Edwards curve using the prime 2^255 − 19",
  "EUF-CMA": "Existential UnForgeability under Chosen-Message Attack: seeing signatures on messages of your choice doesn't let you forge a new one",
  FIPS: "Federal Information Processing Standard, published by NIST",
  "FN-DSA": "FFT over NTRU-Lattice-Based Digital Signature Algorithm (Falcon)",
  GCM: "Galois/Counter Mode",
  GNFS: "General Number Field Sieve, the fastest known classical factoring method",
  HKDF: "HMAC-based Key Derivation Function",
  HMAC: "Hash-based Message Authentication Code",
  HQC: "Hamming Quasi-Cyclic",
  HTTPS: "Hypertext Transfer Protocol Secure",
  "IND-CCA2": "INDistinguishability under adaptive Chosen-Ciphertext Attack: secure even against someone who can have other ciphertexts decrypted",
  "IND-CPA": "INDistinguishability under Chosen-Plaintext Attack: ciphertexts reveal nothing, even for messages the attacker picks",
  KDF: "Key Derivation Function, which turns a shared secret into keys",
  LLL: "Lenstra–Lenstra–Lovász, a fast lattice reduction method",
  LMS: "Leighton–Micali Signature",
  LWE: "Learning With Errors",
  MD5: "Message Digest 5",
  MDS: "Maximum Distance Separable: a matrix that spreads changes as far as possible",
  MAC: "Message Authentication Code, a tag that proves a message came from someone with the key",
  "ML-DSA": "Module-Lattice-Based Digital Signature Algorithm (Dilithium)",
  "ML-KEM": "Module-Lattice-Based Key-Encapsulation Mechanism (Kyber)",
  NIST: "National Institute of Standards and Technology, the US agency that sets these standards",
  NTRU: "Nth-degree Truncated polynomial Ring Units",
  OAEP: "Optimal Asymmetric Encryption Padding",
  "P-256": "A NIST curve built on a 256-bit prime",
  "P-384": "A NIST curve built on a 384-bit prime",
  "P-521": "A NIST curve built on a 521-bit prime",
  PGP: "Pretty Good Privacy, an email encryption program",
  PSS: "Probabilistic Signature Scheme",
  RC4: "Rivest Cipher 4",
  RFC: "Request For Comments, the internet's standards documents",
  RSA: "Rivest–Shamir–Adleman, its three inventors",
  SHA: "Secure Hash Algorithm",
  SIKE: "Supersingular Isogeny Key Encapsulation",
  "SLH-DSA": "Stateless Hash-Based Digital Signature Algorithm (SPHINCS+)",
  SSH: "Secure Shell, for logging in to remote computers",
  SVP: "Shortest Vector Problem",
  TLS: "Transport Layer Security, the protocol that makes HTTPS secure",
  VPN: "Virtual Private Network",
  "WOTS+": "Winternitz One-Time Signature",
  X25519: "Diffie–Hellman on Curve25519, named after its prime 2^255 − 19",
  XMSS: "eXtended Merkle Signature Scheme",
  XOR: "Exclusive or: 1 when two bits differ, 0 when they match",
};

export const TERMS: Record<string, string> = {
  "Bit and byte": "A bit is a single 0 or 1. A byte is 8 bits, enough for a number from 0 to 255 or one plain English letter.",
  Cipher: "A method for scrambling a message with a key so it can be unscrambled later.",
  Ciphertext: "The scrambled message. The readable original is the plaintext.",
  "Digital signature": "A value only the private key's owner can make, and anyone can check with the public key.",
  Deprecated: "Still allowed, but with some risk, and due to be banned. NIST uses “disallowed” once it is banned.",
  Exponent: "How many copies of a number to multiply together: 2^5 = 2 × 2 × 2 × 2 × 2 = 32.",
  Factor: "A number that divides another evenly. 7 is a factor of 77.",
  Hash: "A fixed-size fingerprint of some data. It can't be turned back into the data.",
  Hex: "Counting in sixteens with the digits 0–9 and a–f. Two hex digits hold one byte.",
  "Key agreement": "Two people creating a shared secret over a channel that others can hear.",
  "mod (modulo)": "The remainder after dividing. 17 mod 5 = 2, because 17 = 3 × 5 + 2.",
  Nonce: "A number used only once, so that repeating a message doesn't repeat its ciphertext.",
  Hybrid: "Using two methods together, so an attacker has to break both.",
  Padding: "Extra data added to fill a block or to add randomness.",
  Prime: "A whole number above 1 that only 1 and itself divide evenly: 2, 3, 5, 7, 11 and so on.",
  "Public and private key": "A matched pair. Share the public one freely. Keep the private one to yourself.",
  "Shor's algorithm": "A quantum method that would break RSA, Diffie–Hellman and elliptic curves on a large enough machine.",
  "Symmetric encryption": "Both sides use the same secret key, as in AES.",
  "128-bit security": "Breaking it takes about 2^128 steps, far beyond all the computers on Earth.",
};

const names = Object.keys(ACRONYMS).sort((a, b) => b.length - a.length).map((n) => n.replace("+", "\\+")).join("|");
const FIND = new RegExp(`(?<![\\w-])(${names})(?=s?(?![A-Za-z]))`, "g");

/** The short names appearing in some text, in alphabetical order. */
export const acronymsIn = (text: string): string[] =>
  [...new Set([...text.replaceAll("\u2060", "").matchAll(FIND)].map((m) => m[1]))].sort((a, b) => a.localeCompare(b));

/**
 * Keeps names like AES-128, and short math like (p − 1) or 91 ÷ 3, on one line.
 * U+2060 (word joiner) is invisible and stops a break after the hyphen.
 */
const glue = (text: string) => text
  .replace(/(?<=^|[A-Z0-9]|\b[a-z])-(?=\w)/g, "-\u2060")
  .replace(/\([^()\n]{1,18}\)|\|[^|\n]{1,9}\|/g, (m) => (/[=−+×,]/.test(m) ? m.replaceAll(" ", "\u00a0") : m))
  .replace(/ ÷ /g, "\u00a0÷\u00a0");

const SUPERS = "⁰¹²³⁴⁵⁶⁷⁸⁹ᵃᵇ";
const PLAIN = "0123456789ab";

/** Fills an element with text, giving exponents readable superscripts and acronyms a hover explanation. */
export function fill(node: HTMLElement, text: string): HTMLElement {
  const seen = new Set<string>();
  const parts = new RegExp(`${FIND.source}|\\^([\\wα-ω]+|\\([^)]+\\))|(?<![A-Za-z0-9]{2})_(\\w+|\\([^)]+\\))|([${SUPERS}]+)`, "g");
  let from = 0;
  for (const m of text.matchAll(parts)) {
    const [whole, name, power, low, raised] = m;
    if (name && seen.has(name)) continue;
    node.append(glue(text.slice(from, m.index)));
    const child = document.createElement(name ? "abbr" : low ? "sub" : "sup");
    if (name) {
      seen.add(name);
      child.textContent = name;
      child.dataset.tip = `${name}: ${ACRONYMS[name].replace(/\^255/, "²⁵⁵")}`;
    } else child.textContent = (power ?? low)?.replace(/^\((.*)\)$/, "$1") ?? [...raised].map((c) => PLAIN[SUPERS.indexOf(c)]).join("");
    node.append(child);
    from = m.index + whole.length;
  }
  node.append(glue(text.slice(from)));
  return node;
}
