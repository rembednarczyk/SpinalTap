import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/*
 * A whole figure of the generator (ADR-0132 E4): the limits of its hands, neck and boots, asked from both sides. CI has no scipy and skips them. The
 * steps on Mori's own card want his head, which takes ten seconds to make: with SEKI_GLOWA=<file of head.py --hair A> they run here too, for
 * `pnpm mutate docs/mutacje/adr0132-e4-kroje.json` and `adr0132-e6-kroje.json`. The rest by hand: python3 -I tools/blender/garments/test/test_whole.py
 */
const TESTS = fileURLToPath(new URL("../garments/test/", import.meta.url));
const scipy = spawnSync("python3", ["-I", "-c", "import numpy, scipy, PIL"]).status === 0;
const run = (file: string, ...part: string[]) => spawnSync("python3", ["-I", TESTS + file, ...part], { encoding: "utf8" });

describe.skipIf(!scipy)("a whole figure of the generator (Python with scipy and Pillow)", () => {
  it("every limit of the hands, the neck and the boots from both its sides", () => {
    const done = run("test_whole.py", "Numbers");
    expect(done.status, done.stderr).toBe(0);
  });

  it("the one picture of a figure, the drawing on its clothes and the numbers of its file (E6)", { timeout: 120_000 }, () => {
    const done = run("test_atlas.py");
    expect(done.status, done.stderr).toBe(0);
  });

  it("the toe, the shaft, the collar and what a file keeps, from both sides (E6)", () => {
    const done = run("test_whole.py", "Seen");
    expect(done.status, done.stderr).toBe(0);
  });

  it("the weights of the soft tissue's bones (E3d), on points of a made-up body", () => {
    const done = spawnSync("python3", ["-I", fileURLToPath(new URL("../characters/test/test_tkanki.py", import.meta.url)), "Numbers"], { encoding: "utf8" });
    expect(done.status, done.stderr).toBe(0);
  });

  it.skipIf(!process.env.SEKI_GLOWA)("the hands, the neck and the boots on Mori's card, as in the engine's file", () => {
    const done = run("test_whole.py", "Steps");
    expect(done.status, done.stderr).toBe(0);
  });

  it.skipIf(!process.env.SEKI_GLOWA)("a build that is refused writes nothing, and the boots have the card's colours in the file", () => {
    const done = run("test_built.py");
    expect(done.status, done.stderr).toBe(0);
  });
});
