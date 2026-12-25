import { el } from "./ui";

/** Line drawings on a 24 x 24 grid. */
const GLYPHS: Record<string, string> = {
  laptop: "M5 5h14v10H5zM2 19h20",
  globe: "M12 3a9 9 0 1 0 .01 0M3 12h18M12 3c-5 5-5 13 0 18c5-5 5-13 0-18",
  person: "M12 4a3.5 3.5 0 1 0 .01 0M5 21c0-5 3-8 7-8s7 3 7 8",
  spy: "M2 12c3-5 6.5-7 10-7s7 2 10 7c-3 5-6.5 7-10 7s-7-2-10-7zM12 9a3 3 0 1 0 .01 0",
  open: "M5 11h14v10H5zM8 11V7a4 4 0 0 1 7.5-2M12 15v2.5",
  shut: "M5 11h14v10H5zM8 11V7.5a4 4 0 0 1 8 0V11M12 15v2.5",
  key: "M7.5 8a4 4 0 1 0 .01 0M11.5 12H22M18 12v4M21.5 12v3",
  letter: "M3 6h18v13H3zM3 7l9 7 9-7",
  opened: "M3 10l9-7 9 7v10H3zM3 10l9 6 9-6",
  torn: "M3 6h18v13H3zM3 7l9 7 9-7M13 6l-3 5 4 2-3 6",
  pot: "M5 8h14l-1.5 13h-11zM5 8a7 2.5 0 0 1 14 0a7 2.5 0 0 1-14 0",
  swap: "M4 8h15l-4-4M20 16H5l4 4",
  arrow: "M3 12h17M14 6l6 6-6 6",
  same: "M5 9h14M5 15h14",
  plus: "M12 5v14M5 12h14",
  no: "M6 6l12 12M18 6L6 18",
  yes: "M4 13l5 5L20 6",
  ask: "M8 9a4 4 0 1 1 6 3.5c-1.5.8-2 1.5-2 3M12 20v.1",
  ball: "M12 6a6 6 0 1 0 .01 0",
  bounce: "M2 19c2-10 5-10 7 0c1.5-7 4-7 5.5 0c1-5 3-5 4 0",
  pin: "M12 21c-5-6-7-9-7-12a7 7 0 0 1 14 0c0 3-2 6-7 12zM12 7a2 2 0 1 0 .01 0",
  neat: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  mess: "M3 6l6-3 3 6-6 3zM14 3l7 3-3 6-6-3zM4 14l7-1 1 7-7 1zM14 14l6-2 2 7-6 2z",
  shuffle: "M3 7h4l9 10h5M3 17h4l9-10h5M18 4l3 3-3 3M18 14l3 3-3 3",
  apple: "M12 8c-2-2-7-1-7 5 0 4 3 8 5 8 1 0 1-.5 2-.5s1 .5 2 .5c2 0 5-4 5-8 0-6-5-7-7-5zM12 8c0-2 1-4 3-5",
  blender: "M7 3h10l-1.5 11h-7zM8.5 14h7l1.5 7H7zM9.5 7h5",
  glass: "M6 4h12l-2 17H8zM7 10h10",
  map: "M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14",
  list: "M4 5l2 2 3-4M12 5h8M4 12l2 2 3-4M12 12h8M4 19l2 2 3-4M12 19h8",
  tree: "M12 3v5M12 8l-6 5M12 8l6 5M6 13v4M18 13v4M6 17l-3 4M6 17l3 4M18 17l-3 4M18 17l3 4",
  spare: "M3 6h12v13H3zM3 7l6 6 6-6M19 9v8M15.5 13h7",
};

/** Glyphs are "name" or "name role"; pots carry a paint color instead. */
type Frame = [glyphs: string[], caption: string];
const STORIES: Record<string, Frame[]> = {
  rsa: [
    [["person", "open public", "open public"], "Alice hands out open padlocks. Anyone can take one."],
    [["letter", "arrow", "shut public"], "Bob puts his letter in a box and snaps a padlock shut."],
    [["spy", "shut public", "no secret"], "A spy can hold the box, but can't open it. Neither can Bob."],
    [["key secret", "arrow", "opened result"], "Only Alice has the key, so only she can read it."],
  ],
  "diffie-hellman": [
    [["pot #EAC514", "same", "pot #EAC514"], "Alice and Bob start with the same yellow paint. Everyone can see it."],
    [["pot #EB6D27", "ask", "pot #80AB7E"], "Each stirs in a private color that they never show anyone."],
    [["pot #EB6D27", "swap", "pot #80AB7E"], "They swap pots in the open. Nobody can un-mix the paint."],
    [["pot #A37A68", "same", "pot #A37A68"], "Each adds their private color again. Both pots now match."],
  ],
  "elliptic-curves": [
    [["pin public", "ball"], "Everyone starts a ball at the same place."],
    [["bounce secret"], "Alice bounces it a secret number of times."],
    [["ball", "arrow", "pin public"], "She tells everyone where it stopped, but not how many bounces it took."],
    [["spy", "bounce", "ask secret"], "A spy sees the start and the end, and can't work out the number."],
  ],
  aes: [
    [["neat", "key secret"], "You have a neat deck and a secret password."],
    [["shuffle secret"], "The password decides exactly how to shuffle, ten times over."],
    [["spy", "mess public", "ask"], "To anyone else, the result looks random."],
    [["key secret", "arrow", "neat result"], "With the same password, your friend runs it backwards."],
  ],
  "sha-256": [
    [["apple", "arrow", "blender"], "Put anything in: a word, a photo, a whole film."],
    [["blender", "arrow", "glass result"], "Out comes a small glass, always the same size."],
    [["apple", "same", "glass result"], "The same fruit always makes the same drink. Change one tiny thing and it tastes completely different."],
    [["glass", "arrow", "no secret"], "You can't turn the drink back into fruit."],
  ],
  lattices: [
    [["map secret", "key secret"], "Alice has a good map of a huge city and keeps it to herself."],
    [["list public"], "She shares directions that are all slightly wrong, on purpose."],
    [["spy", "list public", "no secret"], "Follow the wrong directions and the mistakes pile up. A spy gets lost."],
    [["map secret", "arrow", "pin result"], "With the good map, Alice goes straight to the right spot."],
  ],
  "hash-signatures": [
    [["letter secret", "letter secret"], "Seal a “yes” and a “no” in two envelopes. Show everyone the outside."],
    [["opened public", "letter secret"], "To answer, open just one. Only you could have done that."],
    [["opened", "same", "yes result"], "Anyone can check that it fits the envelope you showed before."],
    [["tree result"], "Each pair works once, so make thousands and link them in a tree."],
  ],
  codes: [
    [["letter", "arrow", "spare public"], "Add spare information to a message, so that it can survive damage."],
    [["torn secret"], "Now damage it on purpose before sending it."],
    [["spy", "torn", "ask secret"], "A spy sees a broken message and can't repair it."],
    [["key secret", "arrow", "opened result"], "The right person knows the pattern and fixes it easily."],
  ],
};

const NS = "http://www.w3.org/2000/svg";
export function glyph(token: string): SVGElement {
  const [name, look = ""] = token.split(" ");
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(NS, "path");
  path.setAttribute("d", GLYPHS[name]);
  if (look.startsWith("#")) path.style.fill = look;
  else if (look) svg.setAttribute("class", look);
  svg.append(path);
  return svg;
}

/** Every drawing a story asks for exists. Used by the tests. */
export const missingGlyphs = (): string[] =>
  Object.values(STORIES).flat().flatMap(([g]) => g).map((t) => t.split(" ")[0]).filter((n) => !GLYPHS[n]);
export const storyIds = Object.keys(STORIES);

/** The four-frame picture story for an algorithm. */
export function story(id: string): HTMLElement {
  const list = el("ol", "story");
  for (const [glyphs, caption] of STORIES[id]) {
    const frame = el("li");
    const art = el("div");
    art.append(...glyphs.map(glyph));
    frame.append(art, el("p", "", caption));
    list.append(frame);
  }
  return list;
}
