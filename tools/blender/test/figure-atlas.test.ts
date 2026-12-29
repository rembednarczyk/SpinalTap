import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/*
 * The one picture of a whole figure, the drawing on its clothes and the numbers of its file (ADR-0132 E6), on points of the test's own. CI has no scipy and
 * skips it; `pnpm mutate docs/mutacje/adr0132-e6-kroje.json` runs it by hand. What CI asks of the finished file: `whole-figure-colours.test.ts`.
 */
const TEST = fileURLToPath(new URL("../garments/test/test_atlas.py", import.meta.url));
const scipy = spawnSync("python3", ["-I", "-c", "import numpy, scipy, PIL"]).status === 0;

describe.skipIf(!scipy)("the picture of a whole figure as it is made (Python with scipy and Pillow)", () => {
  it.each(["Charts", "Paint", "Lines", "Numbers"])("%s", { timeout: 60_000 }, (part) => {
    const done = spawnSync("python3", ["-I", TEST, part], { encoding: "utf8" });
    expect(done.status, done.stderr).toBe(0);
  });
});
