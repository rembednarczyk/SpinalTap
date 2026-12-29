import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/*
 * The picture of a whole figure of the generator (ADR-0132 E6), on the engine's file `whole-figure.glb`: nothing drawn black, the garments in their cards'
 * colours. numpy and Pillow alone, so it runs in CI with `SEKI_PYTHON`, as `tools/mesh-tools/test/python-selftests.test.ts` does.
 */
const PYTHON = process.env.SEKI_PYTHON || "python3";
const ready = spawnSync(PYTHON, ["-I", "-c", "import numpy, PIL"]).status === 0;

describe("the picture of a whole figure (Python with numpy and Pillow)", () => {
  it("has its Python in CI", () => {
    expect(ready || !process.env.CI, `${PYTHON} has no numpy or Pillow`).toBe(true);
  });

  it.skipIf(!ready)("draws nothing black and each garment in its card's colour", () => {
    const done = spawnSync(PYTHON, ["-I", fileURLToPath(new URL("../garments/test/test_colours.py", import.meta.url))], { encoding: "utf8" });
    expect(done.status, done.stderr).toBe(0);
  });
});
