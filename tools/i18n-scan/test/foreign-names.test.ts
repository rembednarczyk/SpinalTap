import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { textsOf } from "../src/texts";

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

/**
 * The borrowed genre words the player reads (G-2023): the money is złote and the implant doctor a
 * felczer. Code keeps `eddies` and `ripperdoc` as names, so only texts are read: values of the
 * catalogs without their `{parameters}`, ink without its comments, logic and `{variables}`, and in
 * the other sources the texts that are no bare name: what JSX shows, and anything with a space.
 */
const CURRENCY = "€$";
const WORDS = /(?<![\p{L}_])(?:edd(?:ies\p{L}*|ie|y)|ripper[\s-]?do[ck]\p{L}*|eurodol\p{L}*)(?![\p{L}_])/giu;
const wordsIn = (text: string): string[] => text.replace(/\{\w+\}/g, "").match(WORDS) ?? [];

const inkTexts = (src: string): string[] =>
  src
    .split("\n")
    .map((line) => line.replace(/\/\/.*$/, "").trim())
    .filter((line) => !/^(?:~|VAR\b|=|->|\{ [^"]*:$)/.test(line));

/** The texts of a source the parser reads with the escapes undone, so `\\u20ac$` is found too; `hint` spares it the other files. */
const parsed = (path: string, src: string, hint: RegExp) => (hint.test(src) ? textsOf(path, src) : []);
const signsIn = (path: string, src: string): string[] =>
  (/\.tsx?$/.test(path) ? parsed(path, src, /€|20ac|&euro;/i).map((t) => t.text.replace(/&euro;/gi, "€")) : [src]).filter((t) => t.includes(CURRENCY));
const shownWords = (path: string, src: string): string[] =>
  parsed(path, src, /eddie|eddy|ripper/i)
    .filter((t) => t.shown || /\s/.test(t.text))
    .flatMap((t) => wordsIn(t.text));

/** The values of a catalog: every text of the file that is no property name. */
const catalogTexts = (path: string, src: string): string[] =>
  textsOf(path, src.replace(/^(\s*)"[^"]+":/gm, "$1key:")).map((t) => t.text);

describe("borrowed words of the genre (G-2023)", () => {
  const packages = readdirSync(join(ROOT, "packages")).map((name) => `packages/${name}/src`);
  const found = (paths: readonly string[], read: (path: string, src: string) => string[]): string[] =>
    paths.flatMap((path) => read(path, readFileSync(path, "utf8")).map((hit) => `${relative(ROOT, path)}: ${hit}`));

  it("reads the words the player sees, not keys, parameters, variables or comments", () => {
    const catalog = '// eddies\nexport const X = {\n  "map.marker.ripperdoc": "Mori",\n  "a.b": "Pays {eddies}",\n  "a.c": "Not enough eddies.",\n};';
    expect(catalogTexts("x.ts", catalog).flatMap(wordsIn)).toEqual(["eddies"]);
    const ink = 'VAR eddies = 0\n~ eddies = 3\n// ripperdoc\nA: {eddies} złotych.\nB: Spytaj ripperdoków.\nC: Co do eddie. // eddies';
    expect(inkTexts(ink).flatMap(wordsIn)).toEqual(["ripperdoków", "eddie"]);
    expect(wordsIn("Ripperdok Neon Express! The ripperdoc took five eddies.")).toEqual(["Ripperdok", "ripperdoc", "eddies"]);
    expect(wordsIn("tysiąc eddiesów, ripper-doc, ripper-doków")).toEqual(["eddiesów", "ripper-doc", "ripper-doków"]);
    expect(wordsIn("złote, felczer, sawbones, teddies, eddies_paid")).toEqual([]);
  });

  it("finds the sign written as an escape, and a word in a toast but not in a name", () => {
    const toast = 'const a = "\\u20ac$"; const b = `+${n} eddies`; const c = "eddies"; // €$ eddies\nexport const X = () => <b>&euro;$ Eddies</b>;';
    expect(signsIn("x.tsx", toast)).toEqual(["€$", "€$ Eddies"]);
    expect(shownWords("x.tsx", toast)).toEqual(["eddies", "Eddies"]);
    expect(signsIn("x.tsx", '// €$\nconst a = "zł";')).toEqual([]);
  });

  it("no text in packages/*/src shows the borrowed currency sign or word", () => {
    const paths = packages.flatMap((dir) => files(join(ROOT, dir)));
    expect(paths.length).toBeGreaterThan(500);
    expect(found(paths, signsIn)).toEqual([]);
    expect(found(paths.filter((p) => /\.tsx?$/.test(p)), shownWords)).toEqual([]);
  });

  it("no catalog value says eddies or ripperdoc", () => {
    const paths = files(join(ROOT, "packages/ui/src/i18n"));
    expect(paths.length).toBeGreaterThan(5);
    expect(found(paths, (path, src) => catalogTexts(path, src).flatMap(wordsIn))).toEqual([]);
  });

  it("no line of ink says eddies or ripperdoc", () => {
    const paths = files(join(ROOT, "packages/narrative/ink"));
    expect(paths.length).toBeGreaterThan(5);
    expect(found(paths, (_, src) => inkTexts(src).flatMap(wordsIn))).toEqual([]);
  });
});
