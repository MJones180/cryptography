# Cryptography visualizer

Step-by-step, interactive explanations of the main cryptography algorithms: RSA, Diffie–Hellman, elliptic curves, AES, SHA-256, lattices (ML-KEM), hash-based signatures and error-correcting codes. Written in plain TypeScript with no UI framework.

```sh
npm install
npm run dev     # open the printed URL
npm test        # checks the crypto code, including SHA-256 and AES against Node's
npm run build   # type-check and bundle into dist/
```

- `src/crypto/`: the algorithms, with no display code
- `src/viz/`: one file per picture; add a new one to `src/viz/index.ts`
- `src/captions.ts`: the "What you're seeing" line for every step
- `src/levels.ts`: every step in simple and advanced wording; `src/level.ts` is the switch
- `src/story.ts`: the four-frame picture stories; `src/strength.ts`: strength against key size
- `src/scene.ts`: people joined by lines with messages between them, the look shared by the demos
- `src/simple.ts`: step pictures for the Simple level (tiles, envelopes, padlocks, paint pots, dials)
- `src/quantum.ts`: the quantum computers page
- `src/curves.ts`: which curves are safe, with NIST's phase-out dates (check these when NIST updates them)
- `src/handshake.ts`: the website connection on the start page
- `src/play.ts`: the hands-on extras, such as cracking a key or mining a block
- `src/quiz.ts`: the questions on each page
- `src/glossary.ts`: what every acronym and term means; text is linked to it automatically
- `src/pages.ts`: the start, other-algorithms, comparison and glossary pages
- `src/ui.ts`: shared controls and SVG helpers

RSA, Diffie–Hellman, curves, lattices and codes use toy-sized numbers. AES-128 and SHA-256 are the real algorithms, but nothing here is safe for protecting data.

## Deploying

Hosted on Cloudflare Workers as a static site. `wrangler.jsonc` holds the settings. With the GitHub repo linked, every push to `main` runs `npm run build` and then `npx wrangler deploy`.
