import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/*
 * A whole figure of the generator (ADR-0132 E4): the limits of its hands, neck and boots, asked from both sides. CI has no scipy and skips them. The
 * steps on Mori's own card want his head, which takes ten seconds to make: with SEKI_GLOWA=<file of head.py --hair A> they run here too, for
 * `pnpm mutate docs/mutacje/adr0132-e4-kroje.json`. The rest by hand: python3 -I tools/blender/garments/test/test_whole.py
 */
const TEST = fileURLToPath(new URL("../garments/test/test_whole.py", import.meta.url));
const scipy = spawnSync("python3", ["-I", "-c", "import numpy, scipy, PIL"]).status === 0;
const run = (part: string) => spawnSync("python3", ["-I", TEST, part], { encoding: "utf8" });

describe.skipIf(!scipy)("a whole figure of the generator (Python with scipy and Pillow)", () => {
  it("every limit of the hands, the neck and the boots from both its sides", () => {
    const done = run("Numbers");
    expect(done.status, done.stderr).toBe(0);
  });

  it.skipIf(!process.env.SEKI_GLOWA)("the hands, the neck and the boots on Mori's card, as in the engine's file", () => {
    const done = run("Steps");
    expect(done.status, done.stderr).toBe(0);
  });
});
