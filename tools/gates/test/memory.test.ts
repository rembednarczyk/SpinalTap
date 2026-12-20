import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { eslintArgs, largestFirst, prefixed, runLint, runTypecheck, TSC_SCRIPT, tscJobOf, type TscJob } from "../src/checkers.ts";
import { entryName, localCache, memoryDir, publishDir, publishEslint, publishFile, rerootText, seedDir, seedEslint, seedFile } from "../src/memory.ts";
import { tscFailures } from "../src/parse.ts";

/**
 * The memory of the typecheck and lint gates (measurement 19.12): taken from another work tree only
 * when the tree has none, given back after a green run, and never a result by itself: a changed
 * file and the unchanged files that depend on it are checked again (real tsc and ESLint below).
 */

const REPO = process.cwd();
const scratch = mkdtempSync(join(tmpdir(), "gates-memory-"));
afterAll(() => rmSync(scratch, { recursive: true, force: true }));

const write = (file: string, text: string): void => {
  mkdirSync(join(file, ".."), { recursive: true });
  writeFileSync(file, text);
};

describe("the memory", () => {
  it("is off with SEKI_CACHE=off, else in /tmp or SEKI_GATES_MEMORY", () => {
    expect(memoryDir({ SEKI_CACHE: "off", SEKI_GATES_MEMORY: "/m" })).toBeNull();
    expect(memoryDir({})).toBe("/tmp/seki-gates-memory");
    expect(memoryDir({ SEKI_GATES_MEMORY: "/m" })).toBe("/m");
    expect(entryName("packages/sim")).toBe("packages__sim");
  });

  it("seeds a tree only without its own file, and takes a file back", () => {
    const dir = join(scratch, "seed");
    write(join(dir, "mem/a"), "memory");
    expect(seedFile(join(dir, "mem/a"), join(dir, "tree/a"))).toBe(true);
    expect(readFileSync(join(dir, "tree/a"), "utf8")).toBe("memory");
    write(join(dir, "tree/a"), "own");
    expect(seedFile(join(dir, "mem/a"), join(dir, "tree/a"))).toBe(false);
    expect(readFileSync(join(dir, "tree/a"), "utf8")).toBe("own");
    expect(seedFile(join(dir, "mem/none"), join(dir, "tree/b"))).toBe(false);
    publishFile(join(dir, "tree/a"), join(dir, "mem/a"));
    expect(readFileSync(join(dir, "mem/a"), "utf8")).toBe("own");
  });

  it("shares results named by the key of their inputs: the missing ones in, the newest kept", () => {
    const dir = join(scratch, "city");
    write(join(dir, "mem/generate-k1.bin"), "k1");
    write(join(dir, "mem/generate-k2.bin.9.tmp"), "half");
    write(join(dir, "tree/generate-k2.bin"), "k2");
    expect(seedDir(join(dir, "mem"), join(dir, "tree"))).toBe(1);
    expect(readdirSync(join(dir, "tree")).sort()).toEqual(["generate-k1.bin", "generate-k2.bin"]);
    utimesSync(join(dir, "mem/generate-k1.bin"), 1, 1);
    publishDir(join(dir, "tree"), join(dir, "mem"), 1);
    expect(readdirSync(join(dir, "mem")).filter((f) => !f.endsWith(".tmp"))).toEqual(["generate-k2.bin"]);
    expect(seedDir(join(dir, "none"), join(dir, "tree"))).toBe(0);
  });

  it("moves ESLint's absolute paths to this tree's root, whole strings only", () => {
    const text = '["/r/a.ts","/r/.claude/worktrees/x/b.ts","x/r/c.ts"]';
    expect(rerootText(text, "/r", "/t")).toBe('["/t/a.ts","/t/.claude/worktrees/x/b.ts","x/r/c.ts"]');
    expect(rerootText(text, "/r/.claude/worktrees/x", "/t")).toBe('["/r/a.ts","/t/b.ts","x/r/c.ts"]');
    const dir = join(scratch, "eslint");
    write(join(dir, "one/cache.json"), '["/one/a.ts"]');
    publishEslint(join(dir, "one/cache.json"), join(dir, "mem.json"), "/one");
    expect(seedEslint(join(dir, "mem.json"), join(dir, "two/cache.json"), "/two")).toBe(true);
    expect(readFileSync(join(dir, "two/cache.json"), "utf8")).toBe('["/two/a.ts"]');
    expect(seedEslint(join(dir, "mem.json"), join(dir, "two/cache.json"), "/two")).toBe(false);
  });
});

describe("the typecheck gate", () => {
  it("runs a package's own tsc incremental with memory, plain without, and any other script as it is", () => {
    const has = (p: string): boolean => p === "/r/tools/x/node_modules/.bin/tsc";
    const sim = tscJobOf("/r", "packages/sim", TSC_SCRIPT, "/m", has);
    expect(sim.cmd).toEqual(["/r/node_modules/.bin/tsc", "--noEmit", "-p", ".", "--incremental", "--tsBuildInfoFile", localCache("/r", "tsc/packages__sim.tsbuildinfo")]);
    expect(sim.entry).toBe("/m/tsc/packages__sim.tsbuildinfo");
    expect(tscJobOf("/r", "tools/x", TSC_SCRIPT, "/m", has).cmd[0]).toBe("/r/tools/x/node_modules/.bin/tsc");
    expect(tscJobOf("/r", "packages/sim", TSC_SCRIPT, null, has)).toEqual({ dir: "packages/sim", cmd: ["/r/node_modules/.bin/tsc", "--noEmit", "-p", "."], buildinfo: null, entry: null });
    expect(tscJobOf("/r", "packages/ui", "tsc -p . && node x.js", "/m", has).cmd).toEqual(["pnpm", "run", "typecheck"]);
  });

  it("prints like pnpm -r, so the gate's reader finds tsc's errors", () => {
    const lines = prefixed("packages/sim", "src/a.ts(1,7): error TS2322: Type 'string' is not assignable to type 'number'.\n", 2);
    expect(lines).toEqual(["packages/sim typecheck: src/a.ts(1,7): error TS2322: Type 'string' is not assignable to type 'number'.", "packages/sim typecheck: Failed (kod 2)"]);
    expect(tscFailures(lines)).toEqual([lines[0]]);
  });

  it("starts the largest programs first, the unknown ones last", () => {
    const job = (dir: string): TscJob => ({ dir, cmd: [], buildinfo: `/l/${dir}`, entry: `/m/${dir}` });
    const size: Record<string, number> = { "/l/a": 10, "/m/b": 50, "/l/c": 0 };
    expect(largestFirst([job("c"), job("a"), job("b")], (f) => size[f] ?? 0).map((j) => j.dir)).toEqual(["b", "a", "c"]);
  });

  // Two work trees of two packages, `b` importing `a`; no lib, so tsc takes a fraction of a second.
  const tree = (name: string): string => {
    const root = join(scratch, name);
    const tsconfig = JSON.stringify({ compilerOptions: { strict: true, noEmit: true, noLib: true, types: [] }, include: ["*.ts"] });
    const tsc = `#!/bin/sh\nexec node ${join(REPO, "node_modules/typescript/bin/tsc")} "$@"\n`;
    mkdirSync(join(root, "node_modules/.bin"), { recursive: true });
    writeFileSync(join(root, "node_modules/.bin/tsc"), tsc, { mode: 0o755 });
    const globals = "interface Array<T> {} interface Boolean {} interface Function {} interface IArguments {} interface Number {} interface Object {} interface RegExp {} interface String {} interface CallableFunction {} interface NewableFunction {}\n";
    for (const p of ["a", "b"]) {
      write(join(root, p, "tsconfig.json"), tsconfig);
      write(join(root, p, "globals.ts"), globals);
    }
    write(join(root, "a/index.ts"), "export const size = (n: number): number => n;\n");
    write(join(root, "b/index.ts"), 'import { size } from "../a/index";\nexport const s: number = size(2);\n');
    return root;
  };
  const pkgs = [
    { dir: "a", script: TSC_SCRIPT },
    { dir: "b", script: TSC_SCRIPT },
  ];

  it("takes another tree's memory, yet checks again an unchanged file whose import changed", async () => {
    const memory = join(scratch, "tsc-memory");
    const print = (): void => {};
    const one = tree("tsc-one");
    expect(await runTypecheck(one, pkgs, { jobs: 2, memory, print })).toEqual({ code: 0, failed: [], seeded: 0 });
    // A new tree with the memory of the first; `a` changed so that the unchanged `b` breaks.
    const two = tree("tsc-two");
    write(join(two, "a/index.ts"), "export const size = (n: number): string => `${n}`;\n");
    const lines: string[] = [];
    const r = await runTypecheck(two, pkgs, { jobs: 2, memory, print: (l) => lines.push(l) });
    expect(r).toEqual({ code: 1, failed: ["b"], seeded: 2 });
    expect(tscFailures(lines)).toEqual([expect.stringMatching(/^b typecheck: index\.ts\(2,14\): error TS2322/)]);
    // Run again with nothing changed: the error comes again from tsc's own memory, not a green.
    expect((await runTypecheck(two, pkgs, { jobs: 2, memory, print })).failed).toEqual(["b"]);
    // The failed tree gave nothing back: the memory is still the green first tree's.
    expect(readFileSync(join(memory, "tsc/b.tsbuildinfo"), "utf8")).toBe(readFileSync(localCache(one, "tsc/b.tsbuildinfo"), "utf8"));
  });
});

describe("the lint gate", () => {
  it("lints with ESLint's content cache in the tree, or without a cache", () => {
    expect(eslintArgs("/r/c.json")).toEqual([".", "--cache", "--cache-strategy", "content", "--cache-location", "/r/c.json"]);
    expect(eslintArgs(null)).toEqual(["."]);
  });

  it("takes another tree's cache, yet lints a changed file again", () => {
    const memory = join(scratch, "eslint-memory");
    const eslint = ["node", join(REPO, "node_modules/eslint/bin/eslint.js")];
    const tree = (name: string): string => {
      const root = join(scratch, name);
      write(join(root, "eslint.config.js"), 'export default [{ files: ["**/*.js"], rules: { "no-unused-vars": "error" } }];\n');
      write(join(root, "package.json"), '{ "type": "module" }\n');
      write(join(root, "a.js"), "export const a = 1;\n");
      write(join(root, "b.js"), "export const b = 2;\n");
      return root;
    };
    const one = tree("eslint-one");
    expect(runLint(one, memory, eslint)).toBe(0);
    const two = tree("eslint-two");
    write(join(two, "b.js"), "const unused = 2;\nexport const b = 3;\n");
    expect(runLint(two, memory, eslint)).toBe(1);
    // The seeded cache holds this tree's paths, not the first tree's.
    const cache = readFileSync(localCache(two, "eslint.json"), "utf8");
    expect(cache).toContain(`"${two}/a.js"`);
    expect(cache).not.toContain(`"${one}/`);
  });
});
