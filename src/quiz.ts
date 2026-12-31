export interface Quiz { ask: string; options: string[]; answer: number; why: string; /** Left out, it is asked at both levels. */ level?: "simple" | "advanced" }

export const QUIZ: Record<string, Quiz[]> = {
  rsa: [
    { level: "simple", ask: "Which of these must stay secret?", options: ["The big total", "The second number she publishes", "The two primes"], answer: 2, why: "The other two are the open padlock. Anyone who has the two primes can make the private key." },
    { level: "advanced", ask: "Which of these must stay secret?", options: ["n", "e", "p and q"], answer: 2, why: "n and e are the public key. Anyone who has p and q can compute the private key." },
    { ask: "Bob wants to send Alice a secret. Whose key does he use?", options: ["His own private key", "Alice's public key", "Alice's private key"], answer: 1, why: "Anyone can lock with Alice's public key, and only her private key unlocks it." },
  ],
  "diffie-hellman": [
    { ask: "What do Alice and Bob end up with?", options: ["Each other's secrets", "The same shared key", "A signed message"], answer: 1, why: "They reach the same key without revealing their own secrets." },
    { ask: "Does it prove who you're talking to?", options: ["Yes", "No"], answer: 1, why: "It needs a signature alongside it. Otherwise someone in the middle could pose as each side." },
  ],
  "elliptic-curves": [
    { ask: "What is the private key?", options: ["The starting point", "The number of jumps", "The landing point"], answer: 1, why: "The start and the landing point are public. The number of jumps is the secret." },
    { ask: "Why do people prefer it over RSA?", options: ["Smaller keys for the same strength", "Quantum computers can't break it", "It needs no secret"], answer: 0, why: "A 32-byte curve key matches a 384-byte RSA key. Quantum computers would break both." },
    { ask: "Why might P-384 last longer than Ed25519?", options: ["Quantum computers can't break it", "It's bigger, so there's more margin", "It can't be misused"], answer: 1, why: "Counting the jumps takes far longer on a bigger curve. A large quantum computer would still break both." },
  ],
  aes: [
    { ask: "Who has the key?", options: ["Only the receiver", "Both sides, and nobody else", "Everyone"], answer: 1, why: "AES is symmetric: the same key encrypts and decrypts." },
    { level: "simple", ask: "Which step uses the secret password?", options: ["Swapping the boxes", "Sliding the rows", "Blending in the password square"], answer: 2, why: "Swapping, sliding and stirring are the same for everyone. Only the blending brings in the secret." },
    { level: "advanced", ask: "Which step uses the secret key?", options: ["SubBytes", "ShiftRows", "AddRoundKey"], answer: 2, why: "The other moves are fixed and public. Only AddRoundKey brings in the secret." },
  ],
  "sha-256": [
    { ask: "How do you decrypt a SHA-256 hash?", options: ["With the key", "By running it backwards", "You can't"], answer: 2, why: "There is no key and no way back. You can only guess inputs and compare." },
    { ask: "You change one letter of a long file. What happens to its hash?", options: ["One digit changes", "About half the bits change", "Nothing"], answer: 1, why: "Any change scrambles the whole result, which is why hashes are good at spotting changes." },
  ],
  lattices: [
    { level: "simple", ask: "What stops a spy from working out the secret numbers?", options: ["The numbers are huge", "Every clue is slightly wrong", "The clues are hidden"], answer: 1, why: "Everyone can see the clues. The small mistakes in them grow until the answer is lost." },
    { level: "advanced", ask: "What stops an attacker from solving the equations?", options: ["The numbers are huge", "The answers contain small errors", "The table is secret"], answer: 1, why: "The table is public. The small errors grow during solving and ruin the result." },
    { ask: "Why is everyone moving to this now?", options: ["It is believed safe from quantum computers", "It has the smallest keys", "RSA was broken last year"], answer: 0, why: "Recorded traffic could be decrypted by a future quantum computer, so the switch is starting early." },
  ],
  "hash-signatures": [
    { ask: "Why can a one-time key sign only once?", options: ["It wears out", "Each signature reveals half of its secrets", "The hash changes"], answer: 1, why: "A second signature reveals more secrets, and an attacker can combine them." },
    { ask: "What does the tree add?", options: ["Faster hashing", "One short public key for many one-time keys", "Encryption"], answer: 1, why: "The root stands for every key beneath it." },
  ],
  codes: [
    { ask: "In McEliece, who adds the errors?", options: ["The sender, on purpose", "An attacker", "Noise on the line"], answer: 0, why: "The deliberate errors hide the message. Only the key's owner can repair them." },
    { ask: "What is the main drawback?", options: ["It was broken in 1978", "Very large public keys", "Quantum computers break it"], answer: 1, why: "The public key is at least 261,120 bytes." },
  ],
};
