/** Line icons on a 24 x 24 grid. */
const PATHS: Record<string, string> = {
  start: "M7 4l12 8-12 8z",
  rsa: "M6 11h12v9H6zM8.5 11V7.5a3.5 3.5 0 0 1 7 0V11",
  "diffie-hellman": "M4 8h15l-4-4M20 16H5l4 4",
  "elliptic-curves": "M20 3c-3 6-6 4-10 4a5 5 0 0 0 0 10c4 0 7-2 10 4",
  aes: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  "sha-256": "M9 3L7 21M17 3l-2 18M4 9h17M3 15h17",
  lattices: "M5 19L9 7M5 19l13-4M9 7l13-4M18 15l4-12",
  "hash-signatures": "M12 4v5M12 9l-6 5M12 9l6 5M6 14v6M18 14v6",
  codes: "M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-5",
  choose: "M9 9a3 3 0 1 1 4.5 2.6c-1 .6-1.5 1.2-1.5 2.4M12 17.5v.1M12 3a9 9 0 1 0 .01 0",
  curves: "M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM12 8v5M12 16v.1",
  quantum: "M3 12a9 3.5 0 1 0 18 0a9 3.5 0 1 0-18 0M12 3a3.5 9 0 1 0 .01 0M12 12v.1",
  others: "M4 6h16M4 12h16M4 18h10",
  compare: "M5 20V10M12 20V4M19 20v-7",
  glossary: "M5 4h10a4 4 0 0 1 4 4v12H9a4 4 0 0 1-4-4zM9 9h6M9 13h6",
};
export function icon(id: string): SVGElement {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(ns, "path");
  path.setAttribute("d", PATHS[id] ?? "");
  svg.append(path);
  return svg;
}
