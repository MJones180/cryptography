import type { Viz } from "../ui";
import { aes } from "./aes";
import { codes } from "./codes";
import { dh } from "./dh";
import { ecc } from "./ecc";
import { lattice } from "./lattice";
import { merkle } from "./merkle";
import { rsa } from "./rsa";
import { sha } from "./sha";

export const VIZZES: Viz[] = [rsa, dh, ecc, aes, sha, lattice, merkle, codes];
