import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { WATCHED } from "../src/config.ts";
import { fileTable } from "../src/files.ts";
import { osmFetchUnsafe, plan, STEPS } from "../src/steps.ts";

const REPO = resolve(import.meta.dirname, "../../..");

describe("pnpm map:refresh's steps and files (G-1906)", () => {
  it("bakes the terrain before the furniture that stands on it, and the map's tables to a fixed point", () => {
    const build = plan(REPO, { offline: true, sources: ["osm"], fromCache: false, skip: new Set() }, STEPS).filter((p) => p.step.group === "build");
    expect(build.map((p) => p.skip)).toEqual(build.map(() => null));
    expect(build.map((p) => p.step.cmd.join(" "))).toEqual([
      "pnpm -s osm:build --stats=reports/map-refresh/osm-build.json",
      "pnpm -s map:bake:terrain",
      "pnpm -s osm:props",
      "pnpm -s map:bake",
      "bash tools/bake-fixpoint.sh",
    ]);
    // The report names a step, and --skip takes it, by its id.
    expect(build.map((p) => p.step.id)).toEqual(["osm-build", "map-bake-terrain", "osm-props", "map-bake", "bake-fixpoint"]);
  });

  it("compares the tables baked outside content/lublin too", () => {
    const files = Object.keys(fileTable(REPO));
    for (const f of [
      "data/osm/krakowskie.json",
      "data/terrain/krakowskie.bin",
      "packages/app/public/map/index.json",
      "packages/app/src/city-map-game.generated.ts",
      "packages/sim/src/content/lublin/terrain-bake.generated.ts",
      "packages/sim/src/content/scene-blocks.generated.ts",
    ])
      expect(files).toContain(f);
    expect(files.filter((f) => f.startsWith("data/osm/cache/"))).toEqual([]);
  });

  it("commits in its workflow exactly the files it compares", () => {
    const yml = readFileSync(join(REPO, ".github/workflows/map-refresh.yml"), "utf8").split("\n").map((l) => l.trim());
    const from = yml.findIndex((l) => l.startsWith("watched="));
    const to = yml.findIndex((l) => l.startsWith("mapfile -t paths"));
    const r = spawnSync("bash", ["-euo", "pipefail", "-c", `${yml.slice(from, to + 1).join("\n")}\nprintf '%s\\n' "\${paths[@]}"`], { cwd: REPO, encoding: "utf8" });
    expect(r.stderr).toBe("");
    expect(r.stdout.trimEnd().split("\n")).toEqual(WATCHED);
    expect(yml).toContain('git add -- "${paths[@]}"');
  });

  it("finds osm:fetch of this checkout safe to go online: the agents' User-Agent, no retry after HTTP 429", () => {
    expect(osmFetchUnsafe(REPO)).toBeNull();
  });
});
