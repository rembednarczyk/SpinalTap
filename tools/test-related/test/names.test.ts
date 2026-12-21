import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { importers, isFrozen, relatedTests } from "../src/graph.ts";
import { exportsOf, namedImporters, namedImportsOf } from "../src/names.ts";
import { selectRelated } from "../src/select.ts";

const root = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();

/** The walk's graph as `selectRelated` builds it: the imports and the edges behind the barrels. */
const graphOf = (src: ReadonlyMap<string, string>): { rev: Map<string, Set<string>>; passing: Map<string, Set<string>> } => {
  const rev = importers(src);
  const { named, passing } = namedImporters(src);
  for (const [at, by] of named) rev.set(at, new Set([...(rev.get(at) ?? []), ...by]));
  return { rev, passing };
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
    const { rev, passing } = graphOf(src);
    expect([...relatedTests(rev, ["p/src/index.ts"], 3, 20, passing).tests].sort()).toEqual([
      ["p/test/ns.test.ts", 1],
      ["p/test/own.test.ts", 1],
      ["p/test/passed.test.ts", 1.5],
      ["p/test/side.test.ts", 1],
      ["p/test/types.test.ts", 1.5],
    ]);
    // A change behind the barrel reaches the tests that name it at one step, as a direct import does,
    // past the index that is a hub too.
    expect([...relatedTests(rev, ["p/src/a.ts"], 3, 4, passing).tests].sort()).toEqual([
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
    const dir = mkdtempSync(join(tmpdir(), "test-related-frozen-"));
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
    try {
      for (const [f, text] of Object.entries(files)) {
        mkdirSync(dirname(join(dir, f)), { recursive: true });
        writeFileSync(join(dir, f), text);
      }
      execFileSync("git", ["init", "-q"], { cwd: dir });
      execFileSync("git", ["add", "."], { cwd: dir });
      const o = { depth: 3, hub: 20, max: 2 };
      const a = selectRelated(dir, ["packages/p/src/a.ts"], o);
      expect(a.tests).toHaveLength(5);
      expect(a.chosen).toEqual(["packages/p/test/a1.test.ts", "packages/p/test/a2.test.ts", "packages/p/test/z-frozen.test.ts"]);
      // Through the changed index it takes only what the index passes on: rank 1.5, one of the rest.
      expect(selectRelated(dir, ["packages/p/src/index.ts"], { ...o, max: 0 }).chosen).toEqual([]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("the misses of 20.12 in this checkout (test:related, G-1854)", () => {
  // ADR-0125 4b1 (#1974) raised SAVE_SCHEMA_VERSION; tile-ids-save reads saves carrying it, and
  // item-level-session pins the migrations' steps; both through the packages' index, a hub.
  const melee = [
    "packages/core/src/combat/melee.ts",
    "packages/core/src/items/catalog.ts",
    "packages/core/src/save/save-snapshot.ts",
    "packages/persistence/src/migrations.ts",
    "packages/persistence/src/validate-motion.ts",
    "packages/sim/src/index.ts",
    "packages/sim/src/systems/ai/ganger-fight.ts",
    "packages/sim/src/systems/melee-system.ts",
    "packages/sim/src/systems/player-control-system.ts",
    "packages/sim/src/world/bare-fists.ts",
    "packages/sim/src/world/components/body.ts",
    "packages/sim/src/world/components/entity.ts",
    "packages/sim/src/world/stance-snapshot.ts",
  ];

  it("runs the save's frozen fixtures and the app's migration steps for the change of the save's schema", () => {
    expect(selectRelated(root, melee).chosen).toEqual(expect.arrayContaining(["packages/sim/test/tile-ids-save.test.ts", "packages/app/test/item-level-session.test.ts"]));
    expect(selectRelated(root, ["packages/core/src/save/save-snapshot.ts"]).chosen).toContain("packages/sim/test/tile-ids-save.test.ts");
    expect(selectRelated(root, ["packages/persistence/src/migrations.ts"]).chosen).toContain("packages/app/test/item-level-session.test.ts");
  });

  // ADR-0110 3a (#1977) moved the crews of Kaito's sites; m1-loop takes CONTRACT_SITE_SPAWNS from @seki/sim.
  it("runs the app's loop for a change to the contracts' sites", () => {
    expect(selectRelated(root, ["packages/sim/src/content/contract-plans.ts", "packages/sim/src/content/district-m0.ts"]).chosen).toContain("packages/app/test/m1-loop.test.ts");
  });
});
