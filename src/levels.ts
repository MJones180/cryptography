/**
 * The same material at two levels.
 * Each step is [what happens, why it matters, formal note]: the first two use everyday words only.
 */
export interface Level {
  /** An everyday comparison, shown first at the simple level. */
  like: string;
  /** What keeps it safe, without notation. */
  lock: string;
  steps: [what: string, why: string, formal: string][];
  /** Reference rows for the advanced level. */
  formal: [label: string, text: string][];
  quiz: { ask: string; options: string[]; answer: number; why: string };
}

export const LEVELS: Record<string, Level> = {
  rsa: {
    like: "Think of an open padlock that you hand out to everyone. Anybody can put a message in a box and snap your padlock shut. Only you have the key that opens it. RSA makes a padlock like that out of numbers.",
    lock: "Multiplying two big numbers is easy. Working out which two numbers were multiplied is not.",
    steps: [
      ["Alice picks two special numbers called primes. A prime can't be divided into equal groups: 7 cookies can't be shared evenly between 2, 3, 4, 5 or 6 people.", "These two numbers are her whole secret, so she tells nobody. Everything else is built from them.", "p and q are drawn uniformly from primes of equal length (1,024 bits each for RSA-2048) using a secure random generator and Miller–Rabin tests. FIPS 186-5 also requires |p − q| to be large, which rules out Fermat factoring."],
      ["She multiplies them and tells everyone the answer, but not which two numbers she used.", "Multiplying is the easy direction. You can do it with a pencil, and a computer does it instantly even for enormous numbers.", "n = pq is the modulus. Schoolbook multiplication costs O(k^2) bit operations for k-bit inputs, so key generation is dominated by finding the primes."],
      ["Now try going backwards. You're given only the total and must find the two numbers. The only simple way is to try one after another.", "With small numbers you'd get there. With numbers hundreds of digits long, every computer on Earth working together wouldn't finish. This is the lock.", "Trial division takes O(√n) steps, which is exponential in the length of n. The best known classical method, the general number field sieve (GNFS), is sub-exponential: L_n[1/3, 1.923]."],
      ["Alice uses her two secret numbers to work out a helper number. She keeps this one secret too.", "It takes her a moment, because she knows the two primes. Anyone else would have to find them first.", "φ(n) is the order of the group of units mod n. Knowing φ is equivalent to factoring: p and q are the roots of x^2 − (n − φ + 1)x + n. Standards use λ(n) = lcm(p − 1, q − 1), which gives a smaller d."],
      ["She picks a second number to publish. Together with the total from step 2, it is her open padlock, known as her public key.", "Anyone can now lock messages for her. Publishing it is safe, because it only locks.", "e must be coprime to φ(n) to be invertible. e = 65,537 has only two 1 bits, so encryption takes 16 squarings and one multiplication. A small e is safe only with proper padding."],
      ["Using her helper number, Alice makes the matching key that opens the padlock. This is her private key.", "Picture walking around a clock in equal strides until you land exactly on 1. The number of strides is the key. You can only do this if you know the size of the clock, and that's the secret helper number.", "d = e^(−1) mod φ(n), found with the extended Euclidean algorithm. Implementations usually store d mod (p − 1), d mod (q − 1) and q^(−1) mod p, so that the Chinese remainder theorem makes decryption about four times faster."],
      ["Bob turns his message into a number and locks it with Alice's public key. It becomes a completely different number.", "Neighboring messages land far apart, so the scrambled number gives no hint about the original.", "x ↦ x^e mod n is a permutation of the integers mod n, computed by square-and-multiply in O(log e) multiplications. This is a trapdoor permutation, not yet a secure cipher: it is deterministic, so it can't be IND-CPA secure without padding."],
      ["Alice uses her private key and the original message comes back.", "The two keys undo each other perfectly, like locking and unlocking.", "ed = 1 + kφ(n), so x^(ed) = x · (x^φ)^k ≡ x. Euler's theorem covers x coprime to n, and the Chinese remainder theorem extends it to every x."],
      ["A spy has the padlock and the locked box, but not the key. To make the key they'd have to split Alice's big number.", "Every path the spy tries comes back to that one impossible job.", "The RSA assumption says taking e-th roots mod n is hard for a random target. It is no harder than factoring, but whether it is equally hard is an open question."],
    ],
    formal: [
      ["Key generation", "Random primes p, q; n = pq; e coprime to λ(n) = lcm(p − 1, q − 1); d = e^(−1) mod λ(n). Public (n, e), private d."],
      ["Correctness", "ed ≡ 1 mod λ(n) implies x^(ed) ≡ x modulo both p and q, and so modulo n."],
      ["Security", "Textbook RSA is deterministic and malleable: Enc(a)·Enc(b) = Enc(ab). With OAEP it is IND-CCA2 secure in the random oracle model under the RSA assumption."],
      ["Best known attack", "GNFS. The largest RSA challenge number factored is RSA-260 (862 bits), announced in September 2026."],
      ["Parameters", "2,048 bits gives about 112-bit security and 3,072 bits about 128-bit."],
      ["Ways it goes wrong", "Bleichenbacher padding oracles on PKCS #1 v1.5, Coppersmith's attack on small e with weak padding, primes shared between keys because of poor randomness, and fault attacks on the CRT shortcut."],
      ["Standards", "RFC 8017 (PKCS #1), FIPS 186-5 for signatures."],
    ],
    quiz: { ask: "Someone leaks φ(n) but not p or q. What can an attacker do?", options: ["Nothing useful", "Recover p and q directly", "Decrypt only short messages"], answer: 1, why: "p + q = n − φ(n) + 1 and pq = n, so p and q are the roots of a quadratic." },
  },
  "diffie-hellman": {
    like: "Imagine agreeing on a secret paint color while people watch. You and a friend start with the same yellow, each stir in a private color, swap pots, and stir in your private color again. You both end up with the same shade, and nobody watching can copy it.",
    lock: "Mixing is easy. Un-mixing is not.",
    steps: [
      ["Alice and Bob agree on two starting numbers in the open. These are like the shared yellow paint.", "It doesn't matter who hears them. The secret comes later. The pictures here use paint colors to stand for the numbers.", "Fix a cyclic group G of prime order q with generator g. This demo uses the full multiplicative group mod p, whose order is composite, so it leaks through small subgroups. Real deployments use a safe prime or a prime-order subgroup."],
      ["Alice picks a secret number and mixes it into the shared ones. The result looks unrelated to her secret.", "In the picture, her secret color is stirred into the yellow. Seeing the mix doesn't tell you which color went in.", "a is uniform in [1, q − 1] and A = g^a, computed in O(log a) group operations. Recovering a from A is the discrete logarithm problem (DLP)."],
      ["Bob does the same with his own secret number.", "Neither has told anybody their secret, not even each other.", "B = g^b. Fresh a and b for every session (ephemeral keys) give forward secrecy: stealing a long-term key later doesn't expose old sessions."],
      ["They swap their mixed results. Everyone can see them, and that's fine.", "Only the mixed versions travel. The secret numbers never leave home.", "The transcript is (g, g^a, g^b). Receivers must validate the values: reject 0, 1 and p − 1, and check group membership, to prevent small-subgroup attacks."],
      ["Each mixes their own secret into what they received. Both get exactly the same number.", "Alice's then Bob's, or Bob's then Alice's: the order makes no difference. That shared number becomes the key for their conversation.", "B^a = g^(ab) = A^b. The raw group element isn't uniform bits, so it goes through a key derivation function such as HKDF, together with the transcript."],
      ["The spy has both mixed results but neither secret. Combining the two gives the wrong thing.", "They'd have to un-mix one of them first, and nobody knows a fast way to do that.", "Finding g^(ab) from the transcript is the computational Diffie–Hellman problem (CDH). Telling it from random is the decisional version (DDH). DLP is at least as hard as CDH, which is at least as hard as DDH."],
    ],
    formal: [
      ["Protocol", "A → B: g^a. B → A: g^b. Shared: g^(ab), then HKDF."],
      ["Security", "The key is indistinguishable from random against a passive attacker under DDH. DDH is false in the full group mod p, because Legendre symbols leak a bit, so use the prime-order subgroup."],
      ["Best known attack", "Mod p: number field sieve, L_p[1/3, 1.923]. Any group: Pollard rho in O(√q). If the group order has only small factors, Pohlig–Hellman is far faster."],
      ["Parameters", "ffdhe3072 or X25519 for about 128-bit security."],
      ["Ways it goes wrong", "No authentication (person in the middle), 512-bit export groups (Logjam, 2015), widely shared 1,024-bit primes that allow precomputation, and missing validation of public values."],
      ["Standards", "RFC 7919 (finite-field groups), RFC 7748 (X25519), NIST SP 800-56A."],
    ],
    quiz: { ask: "Why isn't g^(ab) used directly as an AES key?", options: ["It is too short", "It isn't uniformly random bits", "It is public"], answer: 1, why: "It is a structured group element. A key derivation function extracts uniform key material and binds it to the session." },
  },
  "elliptic-curves": {
    like: "Imagine a ball bouncing around an oddly shaped table. If you know how many bounces it made, you can work out where it stopped. If you only see where it stopped, you can't tell how many bounces it took.",
    lock: "Knowing where you landed doesn't tell you how many jumps you made.",
    steps: [
      ["Start with a smooth curve. It's the same above and below the middle line, like a reflection in water.", "Everything here happens by drawing straight lines on this shape.", "Short Weierstrass form: y^2 = x^3 + ax + b with 4a^3 + 27b^2 ≠ 0, so there are no cusps or self-crossings. A point at infinity, O, acts as zero."],
      ["Choose one point to start from. Everyone in the world uses the same one.", "The starting point isn't a secret. What you do from there is.", "The base point G generates a subgroup of large prime order n. It is fixed by the standard, as are a, b and the field."],
      ["Draw a line that just touches the curve at your point, see where it hits the curve again, then flip to the other side.", "The rule is exact, so anyone who starts at the same point lands in the same place.", "Doubling: slope (3x^2 + a) / 2y. A line meets a cubic in three points counted with multiplicity, and three points on a line sum to O."],
      ["This time, draw a line through where you are and where you started, then flip.", "It's the same rule each time: line, hit, flip.", "Addition: slope (y2 − y1) / (x2 − x1). With O as identity and reflection as inverse, this is an abelian group. Associativity is the one axiom that isn't obvious."],
      ["The point leaps around, and there's no visible pattern to where it goes next.", "That lack of pattern is useful: seeing where someone ended up won't tell you how far they went.", "The map k ↦ kP is a group homomorphism from the integers. Inverting it is the elliptic curve discrete logarithm problem."],
      ["Computers prefer whole numbers, so the smooth curve is swapped for a scatter of dots. The jumping rule still works.", "It looks nothing like the curve now, but every jump follows the same recipe.", "Over a prime field, division becomes multiplication by an inverse. Hasse's theorem gives |#E − (p + 1)| ≤ 2√p. This curve has 89 points including O, and 89 is prime, so every point except O generates the group."],
      ["Alice picks a secret number of jumps and shares only the place she lands.", "The number of jumps is her private key. The landing place is her public key.", "The private key is k, uniform in [1, n − 1], and the public key is Q = kG. Implementations use a constant-time ladder, because the timing of a naive double-and-add leaks k."],
      ["Alice and Bob swap landing places. Each then makes their own number of jumps from the other's place. They both end up in the same spot.", "Alice's jumps then Bob's, or Bob's then Alice's: the total is the same. That spot becomes their shared key.", "ECDH: a(bG) = b(aG) = (ab)G. Only the x-coordinate goes to the key derivation function. Validate that received points are on the curve, or use a twist-secure curve such as Curve25519."],
      ["The spy sees the start and the end but not the number of jumps.", "Alice has a shortcut for making her jumps quickly. The spy has no shortcut for counting them.", "Only generic attacks are known for well-chosen curves: Pollard rho needs about 0.886√n group operations. No sub-exponential index calculus is known, which is why 256-bit curves match 3,072-bit RSA."],
    ],
    formal: [
      ["Group", "E(F_p) with chord-and-tangent addition, identity O, and #E = hn with small cofactor h."],
      ["Hard problem", "ECDLP: given G and Q = kG, find k. ECDH relies on the matching CDH assumption."],
      ["ECDSA", "r = x(kG) mod n, s = k^(−1)(H(m) + rd) mod n. Reusing the nonce k for two messages reveals d."],
      ["Best known attack", "Pollard rho, about 2^128 for a 256-bit curve. Curves with small embedding degree (MOV attack) or #E = p (anomalous) are far weaker and are avoided."],
      ["Parameters", "P-256, or Curve25519: y^2 = x^3 + 486662x^2 + x over 2^255 − 19, cofactor 8. This demo: y^2 = x^3 + x + 4 over F_97."],
      ["Ways it goes wrong", "Nonce reuse or bias in ECDSA, invalid-curve attacks, and timing leaks in scalar multiplication."],
      ["Standards", "FIPS 186-5, NIST SP 800-186, RFC 7748 (X25519), RFC 8032 (Ed25519)."],
    ],
    quiz: { ask: "Two ECDSA signatures from the same key share the same r. What follows?", options: ["Nothing, r is public", "The private key can be computed", "The curve is weak"], answer: 1, why: "The same r means the nonce k was reused. Two linear equations in k and d then give both." },
  },
  aes: {
    like: "Think of a very thorough card shuffle that follows an exact recipe set by a secret password. Anyone with the password can run the recipe backwards and restore the deck. Without it, the cards look random.",
    lock: "Nobody has found a shortcut. You'd have to guess the key, and there are more possible keys than you could ever try.",
    steps: [
      ["Put the message into a small square, one character per box. The password gets a square of its own.", "Computers store each character as a short code. That's what you see in the boxes.", "The 16-byte state fills column by column. Each byte is an element of GF(2^8), with arithmetic modulo x^8 + x^4 + x^3 + x + 1."],
      ["Blend the password square into the message square, box by box.", "This is where the secret gets in. Everything else in the recipe is public.", "AddRoundKey is XOR with round key 0. This initial whitening matters: without it, the first SubBytes and ShiftRows could be undone by anyone."],
      ["Swap each box for a different one, using a fixed lookup list.", "It's like a code book: every symbol always becomes the same other symbol. The list is chosen so that the result follows no simple rule.", "The S-box is inversion in GF(2^8) followed by an affine map. It is the only nonlinear step. Its maximum differential probability is 2^(−6)."],
      ["Slide the rows sideways by different amounts.", "This moves neighbors apart, so that the next step mixes boxes that weren't together before.", "ShiftRows sends the four bytes of each column to four different columns. Together with MixColumns it gives full diffusion after two rounds."],
      ["Stir each column so that every box in it depends on all four.", "Change one box and the whole column changes. That's how a small difference starts to spread.", "MixColumns multiplies each column by a fixed MDS matrix over GF(2^8), with branch number 5. Any four consecutive rounds therefore have at least 25 active S-boxes."],
      ["The same mixing as before, with a new version made from the original.", "Using a different version each time means no two rounds are the same.", "The key schedule expands 128 bits into eleven round keys using RotWord, SubWord and round constants. The constants break the symmetry between rounds."],
      ["Repeat the same moves ten times.", "After two or three rounds it already looks like noise. The rest is a safety margin.", "AES-128, 192 and 256 use 10, 12 and 14 rounds. The last round leaves out MixColumns, which adds no security there and lets decryption share the same structure."],
      ["Change one tiny part of the message, and soon every box is different.", "So a near-miss guess looks just as wrong as a wild one. Nobody can get warmer.", "This is the avalanche effect. The bound of 25 active S-boxes over four rounds limits any differential trail to probability 2^(−150), beyond the 2^128 possible inputs."],
      ["With the password, run every move backwards and the message returns.", "Someone without the password can't even start, because the very first move backwards needs it.", "Each layer is invertible: InvSubBytes, InvShiftRows, InvMixColumns, and XOR is its own inverse. In CTR and GCM modes only the forward direction is used."],
    ],
    formal: [
      ["Structure", "A substitution–permutation network on a 128-bit block with 128, 192 or 256-bit keys."],
      ["Security goal", "A pseudorandom permutation: without the key, it can't be told from a random permutation of 128-bit blocks. This is a conjecture backed by analysis, not a reduction to a math problem."],
      ["Best known attack", "Biclique attacks take about 2^126.1 steps for AES-128 and 2^254.4 for AES-256, which is no practical gain. AES-256 has related-key attacks that don't apply to normal use."],
      ["Modes", "The block cipher alone isn't encryption. GCM adds authentication. Reusing a GCM nonce exposes the XOR of the plaintexts and the authentication key."],
      ["Limits", "Collisions between blocks are expected around 2^64 blocks (the birthday bound), so change keys well before that."],
      ["Ways it goes wrong", "Nonce reuse, ECB mode, encryption without authentication (padding oracles), and cache-timing leaks from table lookups. AES-NI hardware instructions avoid the last one."],
      ["Standards", "FIPS 197, NIST SP 800-38A and 800-38D (GCM)."],
    ],
    quiz: { ask: "What would happen if SubBytes were removed?", options: ["AES would only be slower to break", "The whole cipher would become linear and easy to solve", "Nothing, the key still protects it"], answer: 1, why: "Every other step is linear or affine over GF(2), so a few known plaintexts and linear algebra would recover everything." },
  },
  "sha-256": {
    like: "Think of a blender. Put in the same fruit and you always get the same smoothie, but you can't turn the smoothie back into fruit. SHA-256 blends any file into a short fingerprint in the same way.",
    lock: "You can't un-blend it, and nobody has ever found two inputs with the same fingerprint.",
    steps: [
      ["Each letter gets its computer number.", "Everything on a computer is already stored as numbers like these, so this works for photos and films too.", "Input is a bit string of length L < 2^64. The hash is defined on bits, though nearly all software works in bytes."],
      ["Fill the rest of the box with blanks, and note the length at the end.", "The blender only takes full boxes. Writing down the length means two different messages can't end up looking the same.", "Append a 1 bit, then zeros, then L as a 64-bit big-endian integer (Merkle–Damgård strengthening). This is what lets collision resistance of the compression function carry over to the full hash."],
      ["Begin with eight fixed starting numbers. Everybody uses the same ones.", "Starting from the same place is what makes the same input always give the same fingerprint.", "The initial value is the first 32 fractional bits of the square roots of the first eight primes. The 64 round constants come from cube roots of the first 64 primes."],
      ["Most rows move down a place, and two new ones are made by mixing in a piece of the message.", "Each stir is small and simple. The strength comes from doing it many times.", "T1 = h + Σ1(e) + Ch(e, f, g) + K_t + W_t and T2 = Σ0(a) + Maj(a, b, c). The new a is T1 + T2 and the new e is d + T1, all modulo 2^32."],
      ["Each stir mixes the rows a little more.", "By the end, every letter of the message has affected every part of the result.", "Message schedule for t ≥ 16: W_t = σ1(W_(t−2)) + W_(t−7) + σ0(W_(t−15)) + W_(t−16). With the message fixed, the 64 rounds form a permutation of the 256-bit state."],
      ["Add the starting numbers back in and read off the fingerprint.", "This last addition is what makes it impossible to run the blender in reverse.", "This is the Davies–Meyer feed-forward: H_i = E_m(H_(i−1)) + H_(i−1). Without it the compression function would be invertible, since the rounds are."],
      ["Change one letter and the fingerprint changes completely.", "That's how you can tell whether a file was altered, even by a single letter.", "Flipping one input bit flips each output bit with probability close to 1/2. The Hamming distance is distributed like Binomial(256, 1/2): mean 128, standard deviation 8."],
      ["Many different inputs share each box here, so the box can't tell you which one was used.", "The only way to find an input is to keep guessing. A weak password can still be guessed, because there aren't that many.", "Generic costs: about 2^256 for a preimage and 2^128 for a collision, by the birthday bound. Low-entropy inputs need a slow, salted function such as Argon2id instead."],
    ],
    formal: [
      ["Construction", "Merkle–Damgård iteration of a Davies–Meyer compression function that takes a 256-bit state and a 512-bit block."],
      ["Security goals", "Collision, second-preimage and preimage resistance. It is often modeled as a random oracle, which it isn't quite, because of length extension."],
      ["Length extension", "From H(m) and the length of m, anyone can compute H(m ‖ pad ‖ x). So H(key ‖ message) is not a safe authenticator. Use HMAC, SHA-512/256 or SHA-3."],
      ["Best known attack", "Practical collisions for 31 of the 64 steps are published, and 2026 preprints claim 35. No attack on collisions or preimages reaches the full 64."],
      ["Performance", "64 rounds per 64-byte block. Modern processors have dedicated SHA instructions."],
      ["Standards", "FIPS 180-4, RFC 6234, FIPS 198-1 for HMAC."],
    ],
    quiz: { ask: "Why is SHA-256(key ‖ message) a bad way to authenticate a message?", options: ["The key can be read from the hash", "Length extension lets others append data", "SHA-256 has known collisions"], answer: 1, why: "The hash is the full internal state, so anyone can continue hashing from it. HMAC's nested construction prevents that." },
  },
  lattices: {
    like: "Imagine finding the nearest street corner in a city. With a good map it takes a second. With directions like “go 13 blocks northeast, then 10 back”, it's a headache. Now imagine that city has hundreds of directions, not just two.",
    lock: "Every clue you're given is slightly wrong on purpose, and the small mistakes add up until the answer is lost.",
    steps: [
      ["Picture dots in a neat repeating pattern, like the corners of tiles. Two short arrows are enough to reach every dot.", "The short arrows are a good map: it's easy to see where each one takes you.", "A lattice is L(B) = {Bx : x an integer vector} for a basis B of linearly independent vectors. Its determinant |det B| is the same for every basis."],
      ["Here are two long arrows that reach exactly the same dots.", "They're correct but awkward, like a bad map. The good map is the secret, and the bad one is shared.", "B′ = BU with U an integer matrix of determinant ±1 (unimodular). Here the columns of U are (3, 2) and (4, 3), with determinant 1."],
      ["Pick any spot and find the dot closest to it. With the good map, you count a few steps and you're there.", "Alice can do this because she has the good map.", "This is Babai's rounding: v = B⌊B^(−1)t⌉. The error lies in the parallelepiped spanned by the basis, centered at the origin, so short and nearly orthogonal vectors give a close point."],
      ["Try the same with the bad map and you end up far away.", "On this flat picture you could just look. With hundreds of directions, nobody can.", "This is the closest vector problem (CVP), NP-hard in general. Reducing the basis with LLL takes polynomial time but leaves an approximation factor exponential in the dimension. BKZ trades time for quality."],
      ["The same idea can be written as a list of clues about four secret numbers. Each clue blends the four in different amounts, and a dial shows the result.", "If the dials were exact, enough clues would give the secret away. Working it out would be school homework. So one more trick is needed.", "b = As mod q defines a q-ary lattice. Without noise, Gaussian elimination recovers s in O(n^3) operations."],
      ["Nudge each dial by a tiny amount, on purpose.", "Every clue is now slightly wrong, like a witness who is always off by a minute or two.", "LWE: given (A, b = As + e mod q) with small e, find s. The decision version asks to tell b from uniform. Regev (2005) reduced worst-case lattice problems to it, using a quantum reduction."],
      ["Try to work out the secret from the wrong clues and the mistakes snowball.", "The attacker's answers land nowhere near the real ones. Set the errors to zero and watch the attack work.", "Elimination multiplies rows by coefficients of size up to q, so the noise becomes uniform. Real attacks embed LWE as a unique-SVP instance and run BKZ, costing about 2^(0.292β) for block size β, or 2^(0.265β) with quantum sieving."],
      ["Bob adds up a few of the clues, chosen at random. To say yes, he turns the final dial half way around. To say no, he leaves it.", "Nobody can tell which clues he picked, so the total looks random.", "Regev encryption: for random r in {0, 1}^m, u = A^T·r and v = b^T·r + ⌊q/2⌋μ. The leftover hash lemma, or a second use of LWE, makes (u, v) look uniform."],
      ["Alice removes the secret part. What's left is near the top or near the bottom of the ring, which gives the yes or no.", "The small errors nudge it slightly, but not enough to cross to the wrong side.", "v − u·s = e·r + ⌊q/2⌋μ, which is correct whenever |e·r| < q/4. Real parameters make failure so rare that it can't be used to attack the key."],
    ],
    formal: [
      ["Scheme", "ML-KEM is Module-LWE encryption turned into an IND-CCA2 key encapsulation mechanism with a Fujisaki–Okamoto transform."],
      ["Ring", "R_q = Z_q[x] / (x^256 + 1) with q = 3,329. Multiplication uses the number-theoretic transform (NTT)."],
      ["Parameters", "Module rank k = 2, 3 or 4 for ML-KEM-512, 768 and 1024. Public keys are 800, 1,184 and 1,568 bytes, and ciphertexts 768, 1,088 and 1,568 bytes."],
      ["Failure rate", "About 2^(−139) for ML-KEM-512 and lower still for the larger sets, under the usual heuristic analysis."],
      ["Best known attack", "Primal and dual lattice attacks using BKZ with sieving. No attack is known that exploits the module structure for these parameters."],
      ["Ways it goes wrong", "Timing leaks in decapsulation, including secret-dependent division (KyberSlash), and skipping the re-encryption check. Use it alongside X25519 during the transition."],
      ["Standards", "FIPS 203 (ML-KEM), FIPS 204 (ML-DSA)."],
    ],
    quiz: { ask: "Why can't Gaussian elimination solve LWE?", options: ["The matrix isn't invertible", "Row operations amplify the noise until it is uniform", "q is not prime"], answer: 1, why: "Multiplying rows by coefficients of size up to q scales the small errors across the whole range." },
  },
  "hash-signatures": {
    like: "Imagine sealing two envelopes for each question, one for “yes” and one for “no”, and showing everybody the sealed envelopes. To give your answer, you open the matching one. Nobody else could have opened it, so the answer must be yours.",
    lock: "A fingerprint can't be turned back into the thing that made it.",
    steps: [
      ["You need just one tool: a machine that turns anything into a short fingerprint.", "It only works one way. You can check a fingerprint, but you can't rebuild what made it.", "H is modeled as one-way and second-preimage resistant. No algebraic structure is needed, which makes this the most conservative assumption in public-key cryptography."],
      ["For each yes-or-no in your message, make up two secret values: one for yes and one for no.", "These are the contents of the sealed envelopes. Keep them all hidden for now.", "The Lamport secret key is 2 × n random strings for an n-bit digest. In practice they are expanded from one seed with a pseudorandom function."],
      ["Publish a fingerprint of every secret.", "This is like showing everyone the sealed envelopes. They can't see inside, but they'll recognize the contents later.", "The public key is y_(i,b) = H(x_(i,b)). For n = 256 with 32-byte values it is 16 KB, or a single hash if the unopened halves are sent along with the signature."],
      ["To sign, open one envelope from each pair: the one that matches your message.", "The other envelope in each pair stays sealed for good.", "The signature is x_(i,mᵢ) for each bit i of the digest: 8 KB for n = 256. Winternitz chains (WOTS+) sign several bits per chain, trading hashing time for size."],
      ["Anyone can take the opened secrets, make their fingerprints, and compare them with the published ones.", "If they all match, only the owner could have opened them.", "Verification checks H(x_(i,mᵢ)) = y_(i,mᵢ) for every i. A forger who changes any bit needs a preimage of an unopened value, which proves one-time EUF-CMA security."],
      ["Use each set only once. Signing twice opens more envelopes.", "Once both envelopes in a pair are open, anyone can answer yes or no there and pretend to be you.", "If two signed digests differ in d positions, a forger can sign 2^d digests, including the two originals. For random 256-bit digests d is about 128."],
      ["Since each set works once, make many and link them in a family tree of fingerprints.", "The single fingerprint at the top stands for all of them, so that's all you publish.", "This is a Merkle tree over N = 2^h one-time public keys. Leaves and inner nodes are hashed with different prefixes, so that one can't be passed off as the other."],
      ["When you use one set, show how it connects to the top of the tree.", "You only need one neighbor from each level, not the whole tree.", "The authentication path has h = log₂ N sibling hashes. A signature is the one-time signature, the leaf index and this path."],
      ["The checker climbs the tree, combining fingerprints as they go. If they reach the published top, the set is genuine.", "Swap in a fake set and the climb ends somewhere else.", "Verification takes h hashes. A wrong leaf that reaches the right root would give a second preimage somewhere on the path."],
    ],
    formal: [
      ["Stateful schemes", "XMSS and LMS use one tree of one-time keys and must never reuse a leaf. Restoring a backup can break this, so they suit firmware signing on dedicated hardware."],
      ["Stateless scheme", "SLH-DSA (SPHINCS+) uses a hypertree of XMSS trees over few-time keys called FORS. Leaves are chosen pseudorandomly, so there is no state to track."],
      ["Security", "Reduces to properties of the hash function alone. Grover's algorithm at most halves the preimage exponent."],
      ["Parameters", "SLH-DSA-128s: 32-byte public key and 7,856-byte signature. The faster 128f variant has 17,088-byte signatures."],
      ["Ways it goes wrong", "Reusing state in XMSS or LMS, and fault attacks that make a signer produce two signatures from one one-time key."],
      ["Standards", "FIPS 205 (SLH-DSA), NIST SP 800-208 and RFC 8391 (XMSS), RFC 8554 (LMS)."],
    ],
    quiz: { ask: "Why does SLH-DSA not need to remember which keys it has used?", options: ["Each key can be used without limit", "It picks from so many few-time keys that harmful reuse is negligible", "The verifier keeps track"], answer: 1, why: "The leaf is chosen pseudorandomly from a huge hypertree, and FORS tolerates a few reuses." },
  },
  codes: {
    like: "If someone sends “I lvoe pizza”, you can still read it, because language has spare information. Computers add spare information on purpose, so they can repair damaged messages. McEliece makes the damage deliberate, so that only the right person can repair it.",
    lock: "Repairing the damage is easy if you know the pattern behind it, and hopeless if it looks random.",
    steps: [
      ["Write down four yes-or-no answers as ones and zeros, and place them in the overlapping circles.", "Each spot sits in a different mix of circles. That will tell us later which one went wrong.", "The [7, 4, 3] Hamming code: length 7, dimension 4, minimum distance 3. It corrects t = ⌊(3 − 1)/2⌋ = 1 error."],
      ["Add three extra digits so that every circle holds an even number of ones.", "These extras carry no new message. They're there only to help with repairs.", "c = mG with generator G = [I | P]. The parity-check matrix H satisfies GH^T = 0, and its columns are the seven nonzero 3-bit vectors."],
      ["Now something goes wrong on the way: one digit flips. Click any digit to try it.", "On a phone call or a scratched disk, this happens by accident.", "The received word is y = c + e over GF(2), where e has Hamming weight 1. Over a binary symmetric channel, the nearest codeword is the most likely one."],
      ["Count the ones in each circle. A circle with an odd number has a problem.", "You don't need to know the original message to spot this.", "The syndrome is s = Hy^T = He^T. It depends only on the error, not on the message."],
      ["Find the digit that sits in all the bad circles and in none of the good ones. That's the culprit.", "There's always exactly one such digit, so there's no guessing.", "For a single error at position j, s equals column j of H. Since 2^4(1 + 7) = 2^7, the code is perfect: every word is within distance 1 of exactly one codeword."],
      ["Flip it back and the message is repaired.", "This small version can fix one mistake. Bigger versions fix dozens.", "Two errors land within distance 1 of a different codeword, so the decoder miscorrects without noticing. Adding an eighth parity bit detects that case."],
      ["Alice jumbles the repair pattern and shares the jumbled version. Bob uses it, then damages his message on purpose.", "Only Alice knows how it was jumbled, so only she can make the repair. To everyone else it looks random.", "The public key is G′ = SGP with S invertible and P a permutation. c = mG′ + e, and cP^(−1) = (mS)G + eP^(−1), which has the same error weight, so the private decoder works."],
    ],
    formal: [
      ["Scheme", "Classic McEliece uses binary Goppa codes in Niederreiter form: the ciphertext is the syndrome He^T of a secret error vector, which is why it is only 96 bytes at the smallest setting."],
      ["Security", "Two assumptions: decoding a random-looking linear code is hard (the general problem is NP-hard), and a scrambled Goppa code can't be exploited or told apart from random at these parameters."],
      ["Best known attack", "Information-set decoding, from Prange (1962) through Stern and later refinements. The exponent has barely moved in 60 years, and Grover only halves part of it."],
      ["Parameters", "mceliece348864: n = 3,488, k = 2,720, t = 64, with a 261,120-byte public key."],
      ["Ways it goes wrong", "Choosing more structured codes. Generalized Reed–Solomon codes were broken by Sidelnikov and Shestakov in 1992. In the original form, encrypting the same message twice with different errors reveals it."],
      ["Status", "NIST selected HQC, a different code-based design, in March 2025. Classic McEliece wasn't chosen in that round, but it remains unbroken and is going through ISO standardization."],
    ],
    quiz: { ask: "Why does multiplying by P^(−1) not spoil the decryption?", options: ["It removes the errors", "A permutation keeps the number of errors the same", "P is public"], answer: 1, why: "Permuting coordinates preserves Hamming weight, so there are still at most t errors for the private decoder." },
  },
};

/** Picture captions that replace ones with symbols in them, by page and step. */
export const SIMPLE_CAPTIONS: Record<string, Record<number, string>> = {
  rsa: {
    1: "Each box is one person's cookies. White ones are left over. Six cookies can be shared fairly, but a prime number of cookies never can, unless each person gets just one.",
    2: "The two orange sides are secret. The blue total is public. Counting the dots is easy when you know both sides.",
    4: "Alice starts from the two primes, so she can make the helper number. The spy has only the total, so they can't.",
    5: "Blue means public. The two published numbers together are the padlock, and it's fine for a spy to have one, because it only locks.",
    6: "Start at the blue 0 and keep walking around in equal strides. The number of strides it takes to land on the green 1 is the private key.",
    7: "Top: your message goes through the padlock and comes out as another number. Bottom: five messages in a row, and where each one ends up. With numbers this small a few messages barely move. With real sizes they scatter.",
    8: "The same locked message with two different keys. Only the right one gives the message back.",
    9: "Go down each column. Alice knows the two primes, so she can fill in every box. The spy is stuck at the second row, and everything below depends on it.",
  },
  "diffie-hellman": {
    1: "One pot of yellow paint in the middle, where everyone can see it.",
    2: "Alice has two pots: her secret color, and that color stirred into the yellow. Move the slider to change her secret.",
    3: "Bob has made his own pair. Neither can see the other's pots.",
    4: "Only the two mixes have moved to the middle. The secret colors stayed where they were.",
    5: "Look at the last pot on the left and on the right. They're the same color, and it's nowhere in the middle.",
    6: "The spy stirs together everything in the middle and gets the wrong color, because there's too much yellow in it.",
  },
  lattices: {
    5: "Three of the clues. The blue bars show how much of each secret number goes into a clue. The hand on the dial is the answer.",
    6: "The dashed line is where the hand should point. The orange sliver is the mistake added on purpose. Make the mistakes bigger to widen it.",
    7: "One line for each secret number. Orange is where it really is and green is what the attacker works out. Set the mistakes to 0 and they land on top of each other.",
    8: "These are the three clues Bob picked. Below, his total before and after he hides the answer.",
    9: "This is Alice's dial after she removes the secret part. The small white dot is where it would point with no mistakes. It's a little off, but still on the correct side.",
  },
  "elliptic-curves": {
    1: "The two halves are mirror images. Fold along the middle line and they match.",
    3: "The orange line touches the curve at the start and hits it again at the open circle. Flip that to the other side and you've made one jump.",
    4: "The line now runs from the start through the last landing place. Flip the open circle over and you've jumped again.",
    5: "Each jump repeats the same move, and the line always passes through the start.",
    6: "Only whole-number points are left, but the top and bottom halves still mirror each other.",
    7: "The orange path is every jump Alice made. She shows people the two blue dots and keeps the number of jumps to herself.",
    8: "Alice and Bob show everyone the blue dots. Both can reach the green one, and nobody else can.",
    9: "This is all the spy gets: a start and an end, with no path between them.",
  },
  aes: {
    1: "One letter in each box, reading down each column. The password has a square of its own.",
    2: "Mixing the two squares gives a new one. The letters are gone, so from here each box is just a shade.",
    3: "The outlined box was swapped for a different one. Every box gets the same treatment.",
    4: "Follow the outlined row. It slides to the left, and whatever falls off comes back on the right.",
    5: "Follow the outlined column. All four of its boxes come out different.",
    6: "Your tiles, plus the new password tiles, give a fresh mix.",
    7: "Move the slider or press Play. A few rounds are enough to hide every trace of the message.",
    8: "The two messages started one tiny change apart. Green boxes are now different.",
    9: "Drag the slider back to 0, then press Play to watch the message come back.",
  },
  "sha-256": {
    1: "Each letter has a fixed number that every computer agrees on.",
    2: "Blue is your message, green marks where it ends, and the white boxes hold its length. The rest is blank.",
    3: "Eight rows of tiles. These are the same for everyone, every time.",
    4: "Each row moves down one place. The two outlined rows are new, made by mixing in a piece of your message.",
    5: "Press Play and watch the tiles change. The outlined rows are the newest.",
    6: "The finished tiles are the fingerprint. Below it is the same thing written the way computers show it.",
    7: "Two almost identical messages, and two fingerprints with nothing in common. Try your own.",
    8: "Each word goes in the box its fingerprint points to. Knowing the box doesn't tell you the word. Type another and watch it move.",
  },
  "hash-signatures": {
    1: "Even a tiny change gives completely different tiles, and a huge input gives the same number of tiles as a small one.",
    2: "One column for each question. Every envelope is sealed for now.",
    3: "The tiles are the fingerprint of what's inside. Everyone can see the tiles, but not the contents.",
    4: "Blue envelopes are open. In each column, the other one stays sealed.",
    5: "A check mark means that what came out matches the fingerprint published earlier.",
    6: "Look at the first column. Both envelopes are open, so anyone can now answer that question either way.",
    7: "The bottom row is eight sets of envelopes. Each circle above is a fingerprint of the two below it.",
    8: "Green is the set being used. The blue neighbors are sent along with it.",
    9: "Follow the green path up. At each level it joins a blue neighbor. Try the fake set and see where it ends.",
  },
  codes: {
    1: "Each digit sits where circles overlap. The one in the center is in all three.",
    2: "The three blue digits are the extras. Count the ones in any circle: the total is even.",
    3: "Orange marks a digit that flipped. Click any digit to flip it.",
    5: "Green marks the only digit that sits in every bad circle and in no good one.",
    7: "Bob breaks his own message before sending it. Alice can mend it because she knows the hidden pattern.",
  },
};

/** Step titles without jargon, by page and step. */
export const SIMPLE_TITLES: Record<string, Record<number, string>> = {
  rsa: { 5: "Publish a second number", 6: "Make the private key" },
  "elliptic-curves": { 3: "Make the first jump", 4: "Jump again", 5: "Keep jumping" },
  aes: { 2: "Mix in the password", 3: "Swap every box", 4: "Slide the rows", 5: "Stir the columns", 6: "Blend in the password again", 8: "Watch a tiny change spread" },
  "sha-256": { 1: "Turn the text into numbers", 2: "Fill up the box", 3: "Set eight starting rows", 4: "Do one stir", 5: "Stir 64 times", 6: "Add the starting rows back" },
  "hash-signatures": { 3: "Publish their fingerprints", 5: "Check the envelopes", 6: "Never reuse a set", 7: "Link many sets in a tree", 8: "Prove a set belongs", 9: "Climb to the top" },
  codes: { 1: "Start with four digits", 2: "Add three extra digits" },
  lattices: { 5: "Turn it into clues", 6: "Add small mistakes", 8: "Hide a yes or no", 9: "Read it with the secret" },
};

/** Demo introductions without notation, by title. */
export const SIMPLE_PLAYS: Record<string, string> = {
  "Send a word": "Type a word. Each letter becomes a number, gets locked with the public key, and is unlocked with the private key. Compare what Bob types with what a spy sees.",
  "Sign a message, then tamper with it": "A signature proves who wrote something. Only Alice can make hers, and anyone can check it. Change the message that arrives and watch the check fail.",
  "Try to crack it": "Your computer makes a lock and then tries to break it by guessing. Make the number longer and see how quickly the job gets harder.",
  "Sit in the middle": "What if the person carrying the messages is dishonest? Mallory pretends to be Bob when talking to Alice, and Alice when talking to Bob.",
  "Be the spy": "Your computer plays the spy and tries every possible secret, one by one. Make the numbers longer and see how much more work it takes.",
  "Alice's shortcut": "If a spy has to count every jump, how does Alice make so many? She uses a shortcut: each step doubles how far she has gone, so 10 steps already take her past 1,000 jumps.",
  "Watch one change spread": "Each row is one stir of the blender, from top to bottom. Green dots are places where two almost identical messages now differ.",
  "Send a letter": "Your letter is sent as eight yes-or-no answers, one dial for each. Pointing up means no and pointing down means yes. Turn up the mistakes and see when a hand lands in the wrong half.",
};

/** Control labels without notation. */
export const SIMPLE_LABELS: Record<string, string> = {
  "Secret primes p and q": "Alice's two secret primes",
  "Message m (a number)": "Bob's message (a number)",
  "Hops around the clock": "Strides around the clock",
  "Alice's secret a": "Alice's secret number",
  "Bob's secret b": "Bob's secret number",
  "Size of the errors": "Size of the mistakes",
  "Key used for this message": "Set used for this message",
  "Swap in a forged key": "Swap in a fake set",
  "Message (4 bits)": "Message",
  "Rounds completed": "Rounds finished",
  "Message (up to 16 bytes)": "Your message",
  "Key (up to 16 bytes)": "Password",
  "Number of hops": "Stop number (the start is 1)",
  "Alice's private key k": "Alice's secret number",
  "Bob's private key": "Bob's secret number",
  "Secret bit to send": "Secret answer to send",
};
