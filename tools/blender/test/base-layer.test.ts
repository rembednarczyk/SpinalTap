import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { hasPython } from "./python.ts";

/*
 * The heroine's whole body and the layer that belongs to it (ADR-0132 E14a). No other figure may have it: here the code
 * and the data of the repository, in `packages/engine/test/base-layer.test.ts` the files of the game's figures.
 */
const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const TEST = join(ROOT, "tools", "blender", "characters", "test", "test_base_layer.py");
const ready = hasPython("numpy, scipy, PIL");

/** The files under `at` whose text names the layer, its mesh or its pattern. */
const naming = (at: string, kinds: RegExp, words: RegExp): string[] =>
  readdirSync(join(ROOT, at), { recursive: true, encoding: "utf8" })
    .filter((f) => kinds.test(f) && !f.includes("node_modules") && !/(^|\/)dist\//.test(f))
    .map((f) => join(ROOT, at, f))
    .filter((f) => words.test(readFileSync(f, "utf8")))
    .map((f) => relative(ROOT, f))
    .sort();

describe("the base layer is the heroine's alone (ADR-0132 E14a)", () => {
  it("only her own build makes it: no other tool and no card of a figure names it", () => {
    const words = /\b(baselayer|wholebody)\b|Cialo\.baked/;
    expect(naming("tools/blender", /\.(py|json)$/, words)).toEqual(
      ["characters/seki/build.py", "characters/seki/closer.py", "characters/seki/sewing.py", "characters/seki/wardrobe.py", "characters/seki/wholebody.py", "characters/test/test_base_layer.py", "characters/test/test_body_lines.py", "characters/test/test_closer.py", "characters/test/test_wardrobe.py"].map((f) => `tools/blender/${f}`),
    );
  });

  it("the game's code does not know it yet", () => {
    for (const name of ["core", "sim", "engine", "ui", "app"]) expect([name, naming(`packages/${name}/src`, /\.(ts|tsx)$/, /Cialo\.baked|\bwarstwa\b.*\bstrefy\b|extras.*\bstrefy\b/)]).toEqual([name, []]);
  });
});

describe.skipIf(!ready)("its pattern, zones and net (Python with scipy and Pillow)", () => {
  // The fresh build against the game's file takes two minutes and depends on the processor (python-in-ci.test.ts says how), so it runs by hand: python3 -I tools/blender/characters/test/test_base_layer.py File
  it("every measure from both sides", () => {
    const run = spawnSync("python3", ["-I", TEST], { encoding: "utf8" });
    expect(run.status, run.stderr).toBe(0);
  });
});
