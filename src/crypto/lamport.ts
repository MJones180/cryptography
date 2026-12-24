import { sha256, utf8 } from "./sha256";

/** One secret pair per message bit; pair[b] is revealed to sign bit value b. Fixed secrets, for illustration. */
export const lamportSecrets = (bits: number): Uint8Array[][] =>
  Array.from({ length: bits }, (_, i) => [0, 1].map((b) => sha256(utf8(`demo secret ${i}/${b}`)).slice(0, 16)));
export const lamportPublic = (secrets: Uint8Array[][]): Uint8Array[][] => secrets.map((pair) => pair.map((s) => sha256(s)));
export const lamportSign = (secrets: Uint8Array[][], msg: number[]): Uint8Array[] => msg.map((b, i) => secrets[i][b]);
export const lamportVerify = (pub: Uint8Array[][], msg: number[], sig: Uint8Array[]): boolean =>
  msg.every((b, i) => sha256(sig[i]).every((v, k) => v === pub[i][b][k]));
