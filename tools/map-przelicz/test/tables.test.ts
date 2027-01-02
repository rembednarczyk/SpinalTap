import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { BAKED_TABLES, filesOf } from "../src/tables.ts";

const REPO = resolve(import.meta.dirname, "../../..");

/** The generated modules no step of `BAKE_STEPS` writes, each with the command that does. */
const NOT_BAKED: Readonly<Record<string, string>> = {
  "packages/engine/src/renderer/clips/body-clips.generated.ts": "tools/animations/src/import.ts",
  "packages/engine/src/renderer/clips/full-clips.generated.ts": "tools/animations/src/import.ts",
  "packages/engine/src/renderer/clips/draw-clips.generated.ts": "tools/animations/src/draw_clips.py",
  "packages/engine/src/renderer/clips/finger-clips.generated.ts": "tools/animations/src/import.ts",
  "packages/engine/src/renderer/clips/leg-clips.generated.ts": "tools/animations/src/import.ts",
  "packages/engine/src/renderer/clips/lying-lift.generated.ts": "LYING_LIFT=write pnpm exec vitest run packages/engine/test/lying-skin.test.ts",
  "packages/engine/src/renderer/mapcity/facade2077/mural-lines.generated.ts": "tools/blender/patronka/zrob.sh",
  "packages/engine/src/renderer/mapcity/flora-shapes.generated.ts": "pnpm flora",
  "packages/engine/src/renderer/mapcity/graffiti-atlas.generated.ts": "tools/graffiti/graffiti.py",
  "tools/osm-import/src/ortho-widths.generated.ts": "pnpm orto:widths",
};

const roots: string[] = [];
afterEach(() => roots.splice(0).forEach((r) => rmSync(r, { recursive: true, force: true })));

describe("the list of the baked tables (G-1906)", () => {
  // Fails for a new *.generated.ts in no list: a table of the bake joins BAKED_TABLES, another one NOT_BAKED.
  it("has every generated module of the repository that the map's recomputing writes", () => {
    const tracked = spawnSync("git", ["ls-files", "*.generated.ts"], { cwd: REPO, encoding: "utf8" }).stdout.split("\n").filter(Boolean);
    const baked = new Set(filesOf(REPO, BAKED_TABLES));
    expect(tracked.length).toBeGreaterThan(15);
    expect(tracked.filter((f) => !baked.has(f)).sort()).toEqual(Object.keys(NOT_BAKED).sort());
  });

  it("has a file for every entry, and prints them as the shell scripts read them", () => {
    for (const e of BAKED_TABLES) expect(filesOf(REPO, [e]), e).not.toEqual([]);
    const r = spawnSync("node", [join(REPO, "tools/map-przelicz/src/list-tables.ts")], { cwd: tmpdir(), encoding: "utf8" });
    expect(r.stdout).toBe(`${BAKED_TABLES.join("\n")}\n`);
  });

  it("reads an entry as a directory, a file or the files of one directory by their name", () => {
    const root = mkdtempSync(join(tmpdir(), "tables-"));
    roots.push(root);
    for (const f of ["a/x.txt", "a/b/y.txt", "c/one.generated.ts", "c/two.ts", "c/d/three.generated.ts", "e.ts"]) {
      mkdirSync(dirname(join(root, f)), { recursive: true });
      writeFileSync(join(root, f), "");
    }
    expect(filesOf(root, ["e.ts", "c/*.generated.ts", "a", "gone", "gone/*.ts"])).toEqual(["a/b/y.txt", "a/x.txt", "c/one.generated.ts", "e.ts"]);
  });
});
