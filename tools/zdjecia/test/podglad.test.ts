import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { parsePodgladArgs } from "../src/podglad.ts";
import { compilerLines } from "../src/podmiana.ts";
import { changedOutsideText, codeOutsideText, openTextReader, readSources, type Sources, type TextReader, type Texts } from "../src/teksty.ts";
import { stepOf } from "../src/zywa.ts";

/** `pnpm podglad` (decision of the user 26.12): what of a change can go into a game already open. No browser here. */

const SHADER = `import { SHARE } from "./numbers";
import type { X } from "./x";
/* the wall */
const PIECE = /* glsl */ \`
  col *= \${SHARE.toFixed(2)};
\`;
export const WALL_FRAGMENT = /* glsl */ \`void main() {\${PIECE} gl_FragColor = vec4(col, 1.0); }\`;
export const count = (x: X): number => x.n + 2;
`;
const path = "packages/engine/src/wall.ts";

describe("the code outside the shader text", () => {
  const same = (to: string): boolean => codeOutsideText(path, SHADER) === codeOutsideText(path, to);
  it.each([
    ["text of a piece", "col *= ", "col += "],
    ["text of the whole", "gl_FragColor = vec4(col, 1.0);", "gl_FragColor = vec4(col.bgr, 1.0);"],
    ["a comment", "/* the wall */", "// the wall, again"],
    ["a type", "(x: X): number", "(x: Readonly<X>): number"],
  ])("is the same after a change of %s", (_what, from, to) => {
    expect(SHADER).toContain(from);
    expect(same(SHADER.replace(from, to))).toBe(true);
  });
  it.each([
    ["a number", "x.n + 2", "x.n + 3"],
    ["what a piece puts in", "SHARE.toFixed(2)", "SHARE.toFixed(3)"],
    ["a text in a function", "x.n + 2", "`a;${x.n}`.length"],
    ["a short text that is no shader", "x.n + 2;", "x.n + 2;\nexport const ID = `wall`;"],
  ])("is another after a change of %s", (_what, from, to) => {
    expect(SHADER).toContain(from);
    expect(same(SHADER.replace(from, to))).toBe(false);
  });
  it("counts a short text of a constant as code: a name built of it is no shader", () => {
    expect(codeOutsideText(path, "export const ID = `wall-${1}`;")).not.toBe(codeOutsideText(path, "export const ID = `door-${1}`;"));
  });
});

describe("the sources and the shaders' texts of a repository", () => {
  const root = mkdtempSync(join(tmpdir(), "seki-podglad-"));
  let reader: TextReader;
  const put = (file: string, text: string): void => {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), text);
  };
  beforeAll(async () => {
    execFileSync("git", ["init", "-q", root]);
    put("tools/osm-import/src/tiles-install.ts", "globalThis.kafle = true;\n");
    put(path, SHADER);
    put("packages/engine/src/numbers.ts", "export const SHARE = 0.5;\n");
    put("packages/engine/test/wall.test.ts", "1;\n");
    put("packages/app/src/main.ts", "1;\n");
    reader = await openTextReader(root);
  });
  afterAll(async () => {
    await reader.close();
    rmSync(root, { recursive: true, force: true });
  });

  it("reads finished texts, and again after a change of a number they take from another file", async () => {
    const was = readSources(root);
    const texts = await reader.read(was);
    expect([...texts.keys()]).toEqual(["wall.ts WALL_FRAGMENT"]);
    expect(texts.get("wall.ts WALL_FRAGMENT")).toContain("col *= 0.50;");
    put("packages/engine/src/numbers.ts", "export const SHARE = 0.75;\n");
    const is = readSources(root);
    expect((await reader.read(is)).get("wall.ts WALL_FRAGMENT")).toContain("col *= 0.75;");
    expect(changedOutsideText(was, is)).toEqual(["packages/engine/src/numbers.ts"]);
  });

  it("names a file of any package, a new and a lost one, and leaves tests and shader text out", () => {
    const was = readSources(root);
    put(path, SHADER.replace("col *= ", "col += "));
    put("packages/engine/test/wall.test.ts", "1 + 1;\n");
    expect(changedOutsideText(was, readSources(root))).toEqual([]);
    put("packages/app/src/main.ts", "1 + 1;\n");
    put("packages/app/src/new.ts", "1;\n");
    rmSync(join(root, "packages/engine/src/numbers.ts"));
    expect(changedOutsideText(was, readSources(root)).sort()).toEqual(["packages/app/src/main.ts", "packages/app/src/new.ts", "packages/engine/src/numbers.ts"]);
  });
});

describe("the step from the open game to the sources", () => {
  const at = (code: string, texts: Record<string, string>): { sources: Sources; texts: Texts } => ({ sources: { stamps: new Map([["a.ts", code]]), code: new Map([["a.ts", code]]) }, texts: new Map(Object.entries(texts)) });
  const was = at("f(1);", { A: "one", B: "two" });
  it("is nothing, a swap of the changed texts, or a start with its reason", () => {
    expect(stepOf(was, at("f(1);", { A: "one", B: "two" }), false)).toEqual({ kind: "nic" });
    expect(stepOf(was, at("f(1);", { A: "one", B: "three" }), false)).toEqual({ kind: "podmiana", pairs: [{ name: "B", from: "two", to: "three" }] });
    expect(stepOf(was, at("f(2);", { A: "one", B: "three" }), false)).toEqual({ kind: "start", why: "zmiana poza tekstem shaderów: a.ts" });
    expect(stepOf(was, at("f(1);", { A: "one" }), false)).toEqual({ kind: "start", why: "inny zestaw shaderów: B" });
  });
  it("takes the texts alone when asked to, though a number changed too", () => {
    expect(stepOf(was, at("f(2);", { A: "one", B: "three" }), true)).toMatchObject({ kind: "podmiana" });
  });
});

it("says a shader's error once, without the engine's stack", () => {
  const of = (line: number): string => `Error: FRAGMENT SHADER ERROR: 0:${line}: 'x' : undeclared identifier\n\n    at k (http://127.0.0.1:1/assets/a.js:3:1168)`;
  expect(compilerLines([of(318), of(322), "Error: other"])).toEqual(["Error: FRAGMENT SHADER ERROR: 'x' : undeclared identifier", "Error: other"]);
});

describe("the command's words", () => {
  it("makes a list of the frames named", () => {
    const { order } = parsePodgladArgs(["mega", "prog", "--parametry", "look=full", "--godzina", "13", "--rozmiar", "640x360", "--sam-shader", "--out", "/tmp/x"]);
    expect(order).toMatchObject({ out: "/tmp/x", textsOnly: true, plan: { zdjecia: [{ nazwa: "mega", parametry: "look=full", godzina: 13, rozmiar: [640, 360] }, { nazwa: "prog" }] } });
  });
  it.each([
    [[], "podaj kadr"],
    [["megga"], "nieznany kadr"],
    [["mega", "--rozmiar", "640"], "--rozmiar"],
    [["mega", "--godzina", "x"], "godzina"],
    [["lista.json", "--godzina", "13"], "podaj ją samą"],
  ])("refuses %j", (argv, why) => {
    expect(() => parsePodgladArgs(argv)).toThrow(why);
  });
  it("closes without a frame", () => {
    expect(parsePodgladArgs(["--stop"]).stop).toBe(true);
  });
});
