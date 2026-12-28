import { describe, expect, it } from "vitest";
import { farTests, goldenTests, importers, importsOf, isAsset, isGolden, isPartOf, ownerOf, relatedTests, resolveImport, standInsOf } from "../src/graph.ts";

describe("the tests near a change (test:related)", () => {
  it("reads a file's imports and resolves them to repo paths", () => {
    expect(importsOf(`import { a } from "./a";\nimport type { B } from "@seki/core";\nexport { c } from "../c.ts";\nconst d = await import("./d");`)).toEqual(["./a", "@seki/core", "../c.ts", "./d"]);
    const files = new Set(["packages/sim/src/a.ts", "packages/core/src/index.ts", "packages/sim/src/dir/index.ts"]);
    expect(resolveImport("packages/sim/src/b.ts", "./a", files)).toBe("packages/sim/src/a.ts");
    expect(resolveImport("packages/sim/src/b.ts", "@seki/core", files)).toBe("packages/core/src/index.ts");
    expect(resolveImport("packages/sim/src/b.ts", "./dir", files)).toBe("packages/sim/src/dir/index.ts");
    expect(resolveImport("packages/sim/src/b.ts", "vitest", files)).toBeNull();
  });

  it("finds the tests a few steps from the change and stops at a hub", () => {
    // leaf <- mid <- near.test; leaf <- hub (imported by 3 > hub 2) <- a.test, b.test, c.test; leaf <- leaf.test.
    const src = new Map<string, string>([
      ["p/src/leaf.ts", ""],
      ["p/src/mid.ts", `import "./leaf";`],
      ["p/src/hub.ts", `import "./leaf";`],
      ["p/test/near.test.ts", `import "../src/mid";`],
      ["p/test/leaf.test.ts", `import "../src/leaf";`],
      ["p/test/a.test.ts", `import "../src/hub";`],
      ["p/test/b.test.ts", `import "../src/hub";`],
      ["p/test/c.test.ts", `import "../src/hub";`],
    ]);
    const r = relatedTests(importers(src), ["p/src/leaf.ts"], 3, 2);
    expect([...r.tests]).toEqual([
      ["p/test/leaf.test.ts", 1],
      ["p/test/near.test.ts", 2],
    ]);
    expect(r.hubs).toEqual(["p/src/hub.ts"]);
    // A test that imports the changed hub itself still runs.
    expect([...relatedTests(importers(src), ["p/src/hub.ts"], 3, 2).tests.keys()].sort()).toEqual(["p/test/a.test.ts", "p/test/b.test.ts", "p/test/c.test.ts"]);
  });

  it("follows a golden test past hubs and depth, and tells one by its pinned hash (G-1532)", () => {
    // leaf <- a <- b <- hub (imported by 3) <- golden.test, x.test, y.test.
    const src = new Map<string, string>([
      ["packages/p/src/leaf.ts", ""],
      ["packages/p/src/a.ts", `import "./leaf";`],
      ["packages/p/src/b.ts", `import "./a";`],
      ["packages/p/src/index.ts", `export * from "./b";`],
      ["packages/p/test/golden.test.ts", `import "../src";\nexpect(hashOf(run())).toBe("9fb8c152");`],
      ["packages/p/test/x.test.ts", `import "../src";`],
      ["packages/p/test/y.test.ts", `import "../src";`],
    ]);
    const rev = importers(src);
    expect([...relatedTests(rev, ["packages/p/src/leaf.ts"], 3, 2).tests.keys()]).toEqual([]);
    const golden = new Set([...src].filter(([f, t]) => isGolden(f, t)).map(([f]) => f));
    expect([...golden]).toEqual(["packages/p/test/golden.test.ts"]);
    expect(goldenTests(rev, ["packages/p/src/leaf.ts"], golden)).toEqual(["packages/p/test/golden.test.ts"]);
    expect(goldenTests(rev, ["packages/p/src/other.ts"], golden)).toEqual([]);
    expect(isGolden("packages/e/test/cut.test.ts", `const BEFORE = { "k": "6 7608df62" };`)).toBe(true);
    expect(isGolden("packages/e/test/plain.test.ts", `expect(stateHash(a)).toBe(stateHash(b)); const c = "#ff00ff";`)).toBe(false);
    expect(isGolden("tools/t/test/report.test.ts", `const head = "abcd1234";`)).toBe(false);
    // The hash of a stored snapshot is in its `.snap` file, not in the test (G-2088).
    expect(isGolden("packages/s/test/trace.test.ts", `expect(scene(seed)).toMatchSnapshot();`)).toBe(true);
    expect(isGolden("packages/s/test/trace.test.ts", `await expect(text).toMatchFileSnapshot("a.txt");`)).toBe(true);
    expect(isGolden("packages/s/test/snapshot.test.ts", `expect(snapshot(world)).toMatchObject({});`)).toBe(false);
  });

  it("adds the known far dependents of a changed file", () => {
    expect(farTests({ "a.ts": ["x.test.ts", 3], _: "note" }, ["a.ts", "b.ts"])).toEqual(["x.test.ts"]);
  });

  it("counts a changed map tile as the modules that read it (ADR-0114 E1a)", () => {
    expect(standInsOf("packages/app/public/map/2_1.chunks.json")).toEqual(["packages/sim/src/content/lublin/tables.ts", "tools/osm-import/src/tile-tables.ts"]);
    expect(standInsOf("packages/app/public/map/index.json")).toEqual(["packages/sim/src/content/lublin/tables.ts", "tools/osm-import/src/tile-tables.ts"]);
    expect(standInsOf("packages/app/public/map/2_1.props.json")).toEqual(["packages/sim/src/content/lublin/prop-table.ts", "tools/osm-import/src/tile-tables.ts"]);
    expect(standInsOf("packages/app/public/map/2_1.map.json")).toEqual(["packages/sim/src/content/lublin/map-table.ts", "tools/osm-import/src/tile-tables.ts"]);
    expect(standInsOf("packages/app/public/map/2_1.traffic.json")).toEqual(["tools/osm-import/src/traffic-layer.ts"]);
    expect(standInsOf("packages/app/public/map/traffic-routes.json")).toEqual(["tools/osm-import/src/traffic-layer.ts"]);
    expect(standInsOf("packages/app/public/models/manifest.json")).toEqual(["packages/app/public/models/manifest.json"]);
  });

  // G-1556: the assets the tests read from the disk, while a map tile keeps its stand-ins; G-1566: a
  // data file or a config outside public/ and data/ is one too, and a source never is.
  it("tells an asset from a source and a map tile", () => {
    for (const f of ["packages/app/public/city/vehicle-props.glb", "packages/app/public/audio/manifest.json", "data/osm/krakowskie.json", "tools/blender/rooms/a.glb", "tools/x/sources.json", "packages/a/package.json", "docs/register.md"]) expect(isAsset(f), f).toBe(true);
    for (const f of ["packages/engine/src/renderer/vehicle-models.ts", "packages/ui/src/hud/panel.tsx", "packages/app/public/map/2_1.chunks.json", "packages/app/public/map/index.json"]) expect(isAsset(f), f).toBe(false);
  });

  // G-2037: a step several parts of one system import belongs to that system.
  it("finds the source a module is a part of, past the others of its parts", () => {
    const up: Record<string, string[]> = {
      list: ["root"], system: ["list"], drive: ["system"], step: ["drive", "system"], deep: ["step", "drive"],
      lib: ["system", "other"], other: ["list"], ringA: ["ringB", "system"], ringB: ["ringA"], loop: ["loop2"], loop2: ["loop"], crowd: ["drive", "system"], under: ["crowd", "system"],
    };
    const usersOf = (f: string): string[] => up[f] ?? [];
    const isHub = (f: string): boolean => f === "crowd";
    const part = (f: string, of: string): boolean => isPartOf(f, of, usersOf, isHub);
    expect(["drive", "step", "deep", "ringA", "ringB"].filter((f) => part(f, "system"))).toEqual(["drive", "step", "deep", "ringA", "ringB"]);
    expect(["system", "lib", "other", "root", "loop", "crowd", "under"].filter((f) => part(f, "system"))).toEqual([]);
    const owner = (f: string): string | undefined => ownerOf(f, usersOf, isHub);
    expect([owner("drive"), owner("step"), owner("lib"), owner("under"), owner("root")]).toEqual(["system", "system", undefined, undefined, undefined]);
    // The owner is one of the users: a step of two parts neither of which leads to the other has none (the list of all systems would be the owner of every library).
    expect(owner("deep")).toBeUndefined();
  });
});
