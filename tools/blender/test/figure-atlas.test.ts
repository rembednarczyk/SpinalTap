import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { hasPython } from "./python.ts";

/*
 * The one picture of a whole figure, the drawing on its clothes and the numbers of its file (ADR-0132 E6), on points of the test's own. In CI: the job
 * "Models in Python". What CI asks of the finished file: `whole-figure-colours.test.ts`.
 */
const TEST = fileURLToPath(new URL("../garments/test/test_atlas.py", import.meta.url));
const scipy = hasPython("numpy, scipy, PIL");

describe.skipIf(!scipy)("the picture of a whole figure as it is made (Python with scipy and Pillow)", () => {
  it.each(["Charts", "Paint", "Lines", "Numbers"])("%s", (part) => {
    const done = spawnSync("python3", ["-I", TEST, part], { encoding: "utf8" });
    expect(done.status, done.stderr).toBe(0);
  });
});
