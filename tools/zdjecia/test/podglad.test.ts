import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { strip } from "../src/pasek.ts";
import { parsePodgladArgs } from "../src/podglad.ts";
import { compilerLines, swapTexts } from "../src/podmiana.ts";
import { changedOutsideText, codeOutsideText, openTextReader, readSources, type Sources, type TextReader, type Texts } from "../src/teksty.ts";
import { ARENA_FREE_GB, FREE_GB, pageLost, stepOf } from "../src/zywa.ts";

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

describe("a swap in the open game", () => {
  /** The engine's own bookkeeping of programs, without a graphics card: a text with `bad` in it does not compile. */
  const openEngine = (fragment: string) => {
    const live = new Set<object>();
    const effect = (name: { vertexSource: string; fragmentSource: string }) => {
      const e = {
        name,
        _rawVertexSourceCode: name.vertexSource,
        _rawFragmentSourceCode: name.fragmentSource,
        _isReady: true,
        _pipelineContext: {} as object | null,
        onError: null as ((e: unknown, why: string) => void) | null,
        onCompiled: null as ((e: unknown) => void) | null,
        _processShaderCodeAsync: async (): Promise<void> => {
          [e._rawVertexSourceCode, e._rawFragmentSourceCode] = [e.name.vertexSource, e.name.fragmentSource];
          live.add((e._pipelineContext = {}));
          if (e.name.fragmentSource.includes("bad")) e.onError?.(e, "ERROR: 0:3: bad");
          else e.onCompiled?.(e);
        },
      };
      live.add(e._pipelineContext!);
      return e;
    };
    const programs: Record<string, ReturnType<typeof effect>> = {};
    const engine = {
      _compiledEffects: programs,
      _currentEffect: {} as object | null,
      _deletePipelineContext: (c: object) => void live.delete(c),
      scenes: [],
      createEffect: (n: { vertexSource: string; fragmentSource: string; vertexToken?: string; fragmentToken?: string }) => (programs[`${n.vertexToken ?? n.vertexSource}+${n.fragmentToken ?? n.fragmentSource}`] ??= effect(n)),
    };
    const ask = () => engine.createEffect({ vertexSource: "v", fragmentSource: fragment });
    const windows: unknown[] = [];
    const page = { setViewportSize: async (size: unknown) => void windows.push(size), evaluate: (run: (arg: unknown) => unknown, arg: unknown) => run(arg) } as unknown as Parameters<typeof swapTexts>[0];
    ask();
    vi.stubGlobal("window", { __kamera: { getScene: () => ({ getEngine: () => engine }) } });
    return { engine, live, page, ask };
  };
  afterEach(() => vi.unstubAllGlobals());

  it("frees the program it takes the place of, so ten swaps leave as many as there were", async () => {
    const { engine, live, page } = openEngine("wall 0");
    for (let i = 0; i < 10; i++) expect(await swapTexts(page, [{ name: "WALL", from: `wall ${i}`, to: `wall ${i + 1}` }])).toEqual({ programs: 1, unused: [], errors: [] });
    expect(live.size).toBe(1);
    expect(engine._currentEffect).toBeNull();
    expect(Object.values(engine._compiledEffects)[0]!._rawFragmentSourceCode).toBe("wall 10");
  });
  it("gives a material that asks for the first text the program already swapped", async () => {
    const { live, page, ask } = openEngine("wall 0");
    const first = ask();
    await swapTexts(page, [{ name: "WALL", from: "wall 0", to: "wall 1" }]);
    expect(ask()).toBe(first);
    expect(live.size).toBe(1);
  });
  it("goes back to the text it had after one that does not compile, and keeps no program of it", async () => {
    const { engine, live, page } = openEngine("wall 0");
    expect((await swapTexts(page, [{ name: "WALL", from: "wall 0", to: "bad" }])).errors).toEqual(["ERROR: bad"]);
    expect(Object.values(engine._compiledEffects)[0]!._rawFragmentSourceCode).toBe("wall 0");
    expect(live.size).toBe(1);
  });
});

it.each([
  ["page.evaluate: Target crashed ", true],
  ["page.screenshot: Target page, context or browser has been closed", true],
  ["gra się nie buduje:\nboom", false],
  ["page.evaluate: TypeError: x is not a function", false],
])("tells a lost page from an error of the order: %s", (message, lost) => {
  expect(pageLost(new Error(message))).toBe(lost);
});

it("says a shader's error once, without the engine's stack", () => {
  const of = (line: number): string => `Error: FRAGMENT SHADER ERROR: 0:${line}: 'x' : undeclared identifier\n\n    at k (http://127.0.0.1:1/assets/a.js:3:1168)`;
  expect(compilerLines([of(318), of(322), "Error: other"])).toEqual(["Error: FRAGMENT SHADER ERROR: 'x' : undeclared identifier", "Error: other"]);
});

it("asks for more free memory than a page was seen to take, and for less than this machine has", () => {
  // Measured 26.12: the game 4.6 GB, the arena 1.8 GB; the machine has 16.
  expect(FREE_GB).toBeGreaterThan(4.6);
  expect(FREE_GB).toBeLessThan(12);
  expect(ARENA_FREE_GB).toBeGreaterThan(2);
  expect(ARENA_FREE_GB).toBeLessThan(FREE_GB);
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
    [["--arena"], "podaj sytuację areny"],
    [["--arena", "stop", "--godzina", "24"], "od 0 do 24"],
    [["--arena", "stop", "--godzina=-1"], "od 0 do 24"],
    [["--arena", "stop", "--rozmiar", "480"], "--rozmiar"],
  ])("refuses %j", (argv, why) => {
    expect(() => parsePodgladArgs(argv)).toThrow(why);
  });
  it("orders strips of the arena, at 13 in a window wide enough for each unless told otherwise", () => {
    expect(parsePodgladArgs(["--arena", "stop", "cios"]).order).toMatchObject({ plan: null, arena: { situations: ["stop", "cios"], params: "", hour: 13, size: [1056, 480] } });
    expect(parsePodgladArgs(["--arena", "chod", "--godzina", "0", "--rozmiar", "320x640", "--parametry", "look=full"]).order.arena).toEqual({ situations: ["chod"], params: "look=full", hour: 0, size: [320, 640] });
    expect(parsePodgladArgs(["mega"]).order.arena).toBeNull();
  });
  it("closes without a frame", () => {
    expect(parsePodgladArgs(["--stop"]).stop).toBe(true);
  });
});

describe("a strip of the arena", () => {
  afterEach(() => vi.unstubAllGlobals());
  it("plays the situation once, both cameras at each moment, and names the moments", async () => {
    const asked: string[] = [];
    const arena = {
      open: async (name: string, { hour }: { hour: number }) => (asked.push(`${name} ${hour}`), [{ seconds: 0.5, act: "garda" }, { seconds: 2.835, act: "cios" }]),
      aspect: () => 2 / 3,
      shoot: (frame: number, view: string) => (asked.push(`${frame} ${view}`), `${view}${frame}`),
    };
    vi.stubGlobal("window", { __arena: arena });
    let drawn: unknown;
    // The page's part that draws needs a canvas: here it only hands over what it was given.
    const windows: unknown[] = [];
    const page = { setViewportSize: async (size: unknown) => void windows.push(size), evaluate: async (f: (a: unknown) => unknown, a: object | string) => (typeof a === "object" && "rows" in a ? ((drawn = a), `data:image/png;base64,${Buffer.from("png").toString("base64")}`) : f(a)) };
    expect((await strip(page as never, "cios", 21, [1056, 480])).toString()).toBe("png");
    expect(windows).toEqual([{ width: 320, height: 480 }]);
    expect(asked).toEqual(["cios 21", "0 bok", "0 przod", "1 bok", "1 przod"]);
    expect(drawn).toEqual({ rows: [["bok0", "bok1"], ["przod0", "przod1"]], captions: ["0,50 s  garda", "2,83 s  cios"], title: "arena: cios, godz. 21", names: ["z boku", "z przodu"] });
    // No wider than the order's window: the page shows the situation smaller there.
    await strip(page as never, "cios", 21, [300, 480]);
    expect(windows.at(-1)).toEqual({ width: 300, height: 480 });
  });
});
