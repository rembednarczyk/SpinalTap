import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { importers, isFrozen, relatedTests } from "../src/graph.ts";
import { exportsOf, namedImporters, namedImportsOf } from "../src/names.ts";
import { selectRelated } from "../src/select.ts";

/** The walk's graph as `selectRelated` builds it: the imports, and the edges behind the barrels to the changed files. */
const graphOf = (src: ReadonlyMap<string, string>, changed: readonly string[]): { rev: Map<string, Set<string>>; passing: Map<string, Set<string>> } => {
  const rev = importers(src);
  const { named, passing } = namedImporters(src);
  for (const f of changed) rev.set(f, new Set([...(rev.get(f) ?? []), ...(named.get(f) ?? [])]));
  return { rev, passing };
};

/** A throwaway checkout with `files` tracked, for `fn`. */
const withCheckout = (files: Record<string, string>, fn: (dir: string) => void): void => {
  const dir = mkdtempSync(join(tmpdir(), "test-related-names-"));
  try {
    for (const [f, text] of Object.entries(files)) {
      mkdirSync(dirname(join(dir, f)), { recursive: true });
      writeFileSync(join(dir, f), text);
    }
    execFileSync("git", ["init", "-q"], { cwd: dir });
    execFileSync("git", ["add", "."], { cwd: dir });
    fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};

describe("a named import through a barrel (test:related, G-1854)", () => {
  it("reads a module's exports and a file's named imports", () => {
    const e = exportsOf(
      `export const A = 1;\nexport function f() {}\nexport interface I {}\nexport default 3;\nconst b = 2;\nexport { b, b as c };\nexport { d, e as g, type T } from "./x";\nexport type { U } from "./y";\nexport * from "./z";`,
    );
    expect([...e.own].sort()).toEqual(["A", "I", "b", "c", "default", "f"]);
    expect([...e.passed]).toEqual([
      ["d", { spec: "./x", name: "d" }],
      ["g", { spec: "./x", name: "e" }],
    ]);
    expect(e.stars).toEqual(["./z"]);
    expect(
      namedImportsOf(`import { a, b as c, type T } from "@seki/core";\nimport d, { e } from "./e";\nimport f from "./f";\nimport type { G } from "./g";\nimport * as h from "./h";\nimport {\n  // a note\n  i,\n} from "./i";`),
    ).toEqual([
      { spec: "@seki/core", names: ["a", "b"] },
      { spec: "./e", names: ["default", "e"] },
      { spec: "./f", names: ["default"] },
      { spec: "./g", names: [] },
      { spec: "./h", names: null },
      { spec: "./i", names: ["i"] },
    ]);
  });

  it("links an importer to the module that declares the name, through nested barrels, a rename and a cycle", () => {
    const src = new Map<string, string>([
      ["packages/core/src/index.ts", `export * from "./save";\nexport * from "./math";`],
      ["packages/core/src/save/index.ts", `export * from "./save-snapshot";\nexport * from "../index";`],
      ["packages/core/src/save/save-snapshot.ts", `export const SAVE_SCHEMA_VERSION = 69;`],
      ["packages/core/src/math/index.ts", `export { add as plus } from "./vec";`],
      ["packages/core/src/math/vec.ts", `export const add = 1;\nexport default 2;`],
      ["packages/sim/test/a.test.ts", `import { SAVE_SCHEMA_VERSION, plus, missing } from "@seki/core";`],
      ["packages/sim/test/b.test.ts", `import type { SaveSnapshot } from "@seki/core";\nimport * as core from "@seki/core";`],
      // `export *` passes no default on: vec-default.ts has none, c.test keeps its edge to it.
      ["packages/core/src/math/vec-default.ts", `export * from "./vec";`],
      ["packages/sim/test/c.test.ts", `import two from "../../core/src/math/vec-default";`],
    ]);
    const { named, passing } = namedImporters(src);
    expect([...named]).toEqual([
      ["packages/core/src/save/save-snapshot.ts", new Set(["packages/sim/test/a.test.ts"])],
      ["packages/core/src/math/vec.ts", new Set(["packages/sim/test/a.test.ts"])],
    ]);
    // `missing` is declared nowhere: a.test keeps its edge to the index; a namespace takes it all.
    expect(passing.get("packages/core/src/index.ts")).toBeUndefined();
  });

  it("resolves the same relative path from two folders to two modules", () => {
    const src = new Map<string, string>([
      ["p/src/one/index.ts", `export * from "./x";`],
      ["p/src/one/x.ts", `export const A = 1;`],
      ["p/src/two/index.ts", `export * from "./x";`],
      ["p/src/two/x.ts", `export const B = 1;`],
      ["p/test/t.test.ts", `import { A } from "../src/one";\nimport { B } from "../src/two";`],
    ]);
    expect([...namedImporters(src).named.keys()].sort()).toEqual(["p/src/one/x.ts", "p/src/two/x.ts"]);
  });

  it("puts a test that takes only what a barrel passes on half a step behind one that imports it", () => {
    const src = new Map<string, string>([
      ["p/src/index.ts", `export * from "./a";\nexport const own = 1;`],
      ["p/src/a.ts", `export const A = 1;`],
      ["p/test/passed.test.ts", `import { A } from "../src";`],
      ["p/test/types.test.ts", `import type { A } from "../src";`],
      ["p/test/own.test.ts", `import { own } from "../src";`],
      ["p/test/side.test.ts", `import { A } from "../src";\nimport "../src";`],
      ["p/test/ns.test.ts", `import * as all from "../src";`],
    ]);
    const { rev, passing } = graphOf(src, ["p/src/index.ts"]);
    expect([...relatedTests(rev, ["p/src/index.ts"], 3, 20, passing).tests].sort()).toEqual([
      ["p/test/ns.test.ts", 1],
      ["p/test/own.test.ts", 1],
      ["p/test/passed.test.ts", 1.5],
      ["p/test/side.test.ts", 1],
      ["p/test/types.test.ts", 1.5],
    ]);
    // A change behind the barrel reaches the tests that name it at one step, as a direct import does,
    // past the index that is a hub too.
    const behind = graphOf(src, ["p/src/a.ts"]);
    expect([...relatedTests(behind.rev, ["p/src/a.ts"], 3, 4, behind.passing).tests].sort()).toEqual([
      ["p/test/passed.test.ts", 1],
      ["p/test/side.test.ts", 1],
    ]);
    // Without the barrel's edges it was two steps away, and none past an index that is a hub.
    expect([...relatedTests(importers(src), ["p/src/a.ts"], 3, 20).tests].sort()).toEqual([
      ["p/test/ns.test.ts", 2],
      ["p/test/own.test.ts", 2],
      ["p/test/passed.test.ts", 2],
      ["p/test/side.test.ts", 2],
      ["p/test/types.test.ts", 2],
    ]);
    expect([...relatedTests(importers(src), ["p/src/a.ts"], 3, 4).tests]).toEqual([]);
  });
});

describe("a test of frozen data (test:related, G-1854)", () => {
  const tracked = ["packages/sim/test/fixtures/saves/city.json", "packages/sim/test/fixtures/make.mjs", "packages/sim/test/fixtures/floor.ts", "packages/sim/test/sub/a.json"];

  it("is a package's test that names a data file of its own test folder, by its path or its folder's", () => {
    const t = "packages/sim/test/s.test.ts";
    expect(isFrozen(t, `const SAVES = new URL("./fixtures/saves/", import.meta.url);`, tracked)).toBe(true);
    expect(isFrozen(t, `readFileSync(join(here, "fixtures/saves"))`, tracked)).toBe(true);
    expect(isFrozen(t, `read("fixtures/saves/city.json")`, tracked)).toBe(true);
    expect(isFrozen("packages/sim/test/sub/s.test.ts", `read("./a.json")`, tracked)).toBe(true);
    // Code in the fixtures is not data, nor a name that only begins like the folder's, nor another package's test.
    expect(isFrozen(t, `import "./fixtures/floor";\nrun("./fixtures/make.mjs");`, tracked)).toBe(false);
    expect(isFrozen(t, `read("./fixtures/saves-old/")`, tracked)).toBe(false);
    expect(isFrozen("packages/core/test/s.test.ts", `read("../../sim/test/fixtures/saves/")`, tracked)).toBe(false);
    expect(isFrozen("tools/x/test/s.test.ts", `read("./fixtures/saves/")`, ["tools/x/test/fixtures/saves/a.json"])).toBe(false);
  });
});

describe("a frozen test past the limit (test:related, G-1854)", () => {
  it("runs one that imports a changed module itself, not one a step or half a step farther", () => {
    const read = `read("./fixtures/save.json");`;
    const files: Record<string, string> = {
      "packages/p/src/index.ts": `export * from "./a";`,
      "packages/p/src/a.ts": `export const A = 1;`,
      "packages/p/src/b.ts": `import { A } from "./a";\nexport const B = A;`,
      "packages/p/test/fixtures/save.json": "{}",
      "packages/p/test/z-frozen.test.ts": `import { A } from "../src";\n${read}`,
      "packages/p/test/z-far.test.ts": `import { B } from "../src/b";\n${read}`,
    };
    for (const n of [1, 2, 3]) files[`packages/p/test/a${n}.test.ts`] = `import { A } from "../src/a";\nimport { B } from "../src/b";`;
    withCheckout(files, (dir) => {
      const o = { depth: 3, hub: 20, max: 2 };
      const a = selectRelated(dir, ["packages/p/src/a.ts"], o);
      expect(a.tests).toHaveLength(5);
      expect(a.chosen).toEqual(["packages/p/test/a1.test.ts", "packages/p/test/a2.test.ts", "packages/p/test/z-frozen.test.ts"]);
      // Through the changed index it takes only what the index passes on: rank 1.5, one of the rest.
      expect(selectRelated(dir, ["packages/p/src/index.ts"], { ...o, max: 0 }).chosen).toEqual([]);
    });
  });
});

describe("the edges behind a barrel in the walk (test:related, G-1854)", () => {
  // Every module's importers by name made 13 of 77 sampled modules hubs and lost their tests a step
  // farther (scout-drone-system 24 -> 13); the walk takes them for the changed files alone.
  it("adds the changed files' importers by name and leaves the size of a module farther as its imports make it", () => {
    const files: Record<string, string> = {
      "packages/p/src/index.ts": `export * from "./m";\nexport * from "./x";`,
      "packages/p/src/x.ts": `export const X = 1;`,
      "packages/p/src/m.ts": `import { X } from "./x";\nexport const M = X;`,
      "packages/p/test/x-by-name.test.ts": `import { X } from "../src";`,
      "packages/p/test/m1.test.ts": `import { M } from "../src/m";`,
      "packages/p/test/m2.test.ts": `import { M } from "../src/m";`,
    };
    for (const n of [1, 2, 3]) files[`packages/p/test/n${n}.test.ts`] = `import { M } from "../src";`;
    withCheckout(files, (dir) => {
      // m.ts: two importers, five with the names behind the index; a hub of 3 stops it only at five.
      expect(selectRelated(dir, ["packages/p/src/x.ts"], { depth: 3, hub: 3, max: 40 }).tests).toEqual([
        "packages/p/test/x-by-name.test.ts",
        "packages/p/test/m1.test.ts",
        "packages/p/test/m2.test.ts",
      ]);
      expect(selectRelated(dir, ["packages/p/src/m.ts"], { depth: 3, hub: 3, max: 40 }).tests).toEqual([
        "packages/p/test/m1.test.ts",
        "packages/p/test/m2.test.ts",
        "packages/p/test/n1.test.ts",
        "packages/p/test/n2.test.ts",
        "packages/p/test/n3.test.ts",
      ]);
    });
  });
});
