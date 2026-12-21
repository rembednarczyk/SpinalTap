import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { bakeTests, rootScripts } from "../src/bake.ts";
import { selectRelated } from "../src/select.ts";
import { root, withCheckout } from "./checkout.ts";

const TABLE_TESTS = [
  "packages/app/test/city-map-game.test.ts",
  "packages/app/test/metro-near.test.ts",
  "packages/app/test/walk-areas.test.ts",
  "packages/engine/test/skyline-landmarks.test.ts",
  "packages/sim/test/baked-terrain.test.ts",
];

/** A checkout whose bake runs a test through a script it calls, and reaches a tile's module four steps away. */
const CHECKOUT: Record<string, string> = {
  "package.json": JSON.stringify({
    scripts: {
      "map:bake": 'pnpm -s map:bake:terrain && CITY_MAP_BAKE=write vitest run packages/a/test/table.test.ts -t "is the table"',
      "map:bake:terrain": 'CITY_MAP_BAKE=write vitest run "packages/s/test/terrain.test.ts" -t "the terrain"',
      "map:other": "vitest run packages/s/test/other.test.ts",
    },
  }),
  "packages/sim/src/content/lublin/prop-table.ts": "export const PROPS = 1;",
  "packages/sim/src/content/lublin/map-table.ts": "export const MAP = 1;",
  "packages/sim/src/content/lublin/tables.ts": "export const CHUNKS = 1;",
  "packages/app/public/map/0_0.props.json": "{}",
  "packages/app/public/map/0_0.map.json": "{}",
  "packages/app/public/map/0_0.traffic.json": "{}",
  "packages/s/src/deep1.ts": `import "../../sim/src/content/lublin/prop-table";`,
  "packages/s/src/deep2.ts": `import "./deep1";`,
  "packages/s/src/deep3.ts": `import "./deep2";\nimport "./cuts.generated";\nimport "./look.css";`,
  "packages/s/src/cuts.generated.ts": "export const CUTS = [];",
  "packages/s/src/far.generated.ts": "export const FAR = [];",
  "packages/s/src/look.css": "",
  "packages/s/test/fixtures/tiles.ts": `export const seed = readFileSync(join(DIR, "seed.json"));`,
  "packages/s/test/fixtures/seed.json": "{}",
  "packages/s/test/fixtures/other.json": "{}",
  "packages/s/test/terrain.test.ts": `import "../src/deep3";\nimport "./fixtures/tiles";`,
  "packages/s/test/other.test.ts": `import "../src/deep3";\nimport "./fixtures/tiles";`,
  "packages/a/test/table.test.ts": `import "../../sim/src/content/lublin/map-table";`,
};

describe("the tests of the baked tables (test:related, G-1862)", () => {
  it("takes the bake's tests from its script, through the scripts it calls", () => {
    expect(bakeTests(rootScripts(root))).toEqual(TABLE_TESTS);
    expect(bakeTests(JSON.parse(CHECKOUT["package.json"]!).scripts)).toEqual(["packages/a/test/table.test.ts", "packages/s/test/terrain.test.ts"]);
    // A script calling itself, or one that is not there, ends the walk.
    expect(bakeTests({ "map:bake": "pnpm map:bake && pnpm run gone && vitest run t/a.test.ts" })).toEqual(["t/a.test.ts"]);
    expect(bakeTests({})).toEqual([]);
  });

  // ADR-0094 E5 (#1984) changed the furniture of eight tiles and the index; baked-terrain's table of the
  // barriers' cuts went stale and failed only in CI.
  it("runs the tables' tests for the change of the tiles' furniture, past the limit", () => {
    const furniture = ["-1_0", "-2_-1", "0_-1", "0_0", "1_0", "2_0", "2_1", "3_1"].map((t) => `packages/app/public/map/${t}.props.json`);
    const change = [...furniture, "packages/app/public/map/index.json", "tools/osm-import/src/props-zones.ts", "tools/osm-import/src/props-gen.ts"];
    const { chosen, baked } = selectRelated(root, change);
    expect(baked).toContain("packages/sim/test/baked-terrain.test.ts");
    expect(chosen).toEqual(expect.arrayContaining([...baked]));
    expect(selectRelated(root, ["packages/app/public/map/0_0.props.json"], { depth: 3, hub: 20, max: 0 }).chosen).toContain("packages/sim/test/baked-terrain.test.ts");
  });

  it("runs none of them for a change outside the tables' data", () => {
    for (const file of [
      "packages/app/public/map/0_0.traffic.json",
      "packages/sim/src/systems/combat-system.ts",
      "tools/osm-import/src/ortho-widths.generated.ts",
      "packages/ui/src/styles.css",
      "docs/glitches.md",
    ]) {
      const { chosen, baked } = selectRelated(root, [file]);
      expect(baked, file).toEqual([]);
      expect(chosen, file).not.toContain("packages/sim/test/baked-terrain.test.ts");
    }
  });

  it("goes by what each test's imports reach at any depth: a tile's module, a generated table, a file its helper names", () => {
    withCheckout(CHECKOUT, (dir) => {
      const baked = (file: string, max = 40): { chosen: readonly string[]; baked: readonly string[] } => selectRelated(dir, [file], { depth: 3, hub: 20, max });
      const terrain = ["packages/s/test/terrain.test.ts"];
      expect(baked("packages/app/public/map/0_0.props.json", 0)).toEqual(expect.objectContaining({ chosen: terrain, baked: terrain }));
      expect(baked("packages/app/public/map/0_0.map.json").baked).toEqual(["packages/a/test/table.test.ts"]);
      expect(baked("packages/s/src/cuts.generated.ts").baked).toEqual(terrain);
      expect(baked("packages/s/test/fixtures/seed.json").baked).toEqual(terrain);
      // Not reached, or not data: a tile no test reads, a table no test imports, a file no helper names, a style.
      for (const file of ["packages/app/public/map/0_0.traffic.json", "packages/s/src/far.generated.ts", "packages/s/test/fixtures/other.json", "packages/s/src/look.css", "packages/s/src/deep1.ts"]) {
        expect(baked(file).baked, file).toEqual([]);
      }
      // The other test is as far as the bake's from the tile, past the walk's depth.
      expect(baked("packages/app/public/map/0_0.props.json").chosen).not.toContain("packages/s/test/other.test.ts");
    });
  });

  it("names the bake when it runs a table's test, and not otherwise", () => {
    const list = (file: string): string => execFileSync("node", [join(root, "tools/test-related/src/related.ts"), file, "--list"], { cwd: root, encoding: "utf8" });
    expect(list("packages/app/public/map/0_0.props.json")).toMatch(/^zmiana danych mapy: pnpm map:bake \(.*baked-terrain\.test\.ts/m);
    expect(list("packages/app/public/map/0_0.traffic.json")).not.toContain("map:bake");
  });
});
