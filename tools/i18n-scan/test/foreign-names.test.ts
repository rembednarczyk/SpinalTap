import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Brand and faction names that belong to someone else must not reach the player (G-2022): the
 * scanner once said KIROSHI, a company from Cyberpunk 2077, and an implant shop NEUROTEK, a
 * registered mark. The catalogs, the dialogue and the signs in the map content are read whole,
 * comments too, so a borrowed name does not come back through a copied note.
 */
const ROOT = join(__dirname, "..", "..", "..");
const READ = ["packages/ui/src", "packages/narrative/ink", "packages/sim/src/content"];
const TEXT = /\.(?:ts|tsx|css|ink|json)$/;
const FOREIGN = [
  "arasaka",
  "biotechnica",
  "dynalar",
  "kang tao",
  "kerenzikov",
  "kiroshi",
  "maelstrom",
  "militech",
  "netwatch",
  "neurotek",
  "sandevistan",
  "trauma team",
  "tyger claw",
  "zetatech",
];
const PATTERN = new RegExp(`\\b(?:${FOREIGN.join("|")})`, "gi");

const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const path = join(dir, e.name);
    return e.isDirectory() ? files(path) : TEXT.test(e.name) ? [path] : [];
  });

const foreignIn = (text: string): string[] => text.match(PATTERN) ?? [];

describe("names from other games and companies (G-2022)", () => {
  it("finds a borrowed name in any case, and leaves our own alone", () => {
    expect(foreignIn('"scan.brand": "KIROSHI · SKAN"')).toEqual(["KIROSHI"]);
    expect(foreignIn('sign: "Neurotek"')).toEqual(["Neurotek"]);
    expect(foreignIn("HITOMI · SKAN, SPLOT, Tessen, Hebi")).toEqual([]);
  });

  it.each(READ)("none is left in %s", (dir) => {
    const read = files(join(ROOT, dir));
    expect(read.length).toBeGreaterThan(5);
    const found = read.flatMap((path) => foreignIn(readFileSync(path, "utf8")).map((name) => `${relative(ROOT, path)}: ${name}`));
    expect(found).toEqual([]);
  });
});
