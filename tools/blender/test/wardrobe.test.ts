import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { hasPython } from "./python.ts";

/*
 * The four whole garments of the heroine's dress (ADR-0132 E14b): their cut, measured on garments sewn anew from the game's file. What the file
 * itself has to keep is in `packages/engine/test/base-layer.test.ts`.
 * In CI: the job "Models in Python".
 */
const TEST = fileURLToPath(new URL("../characters/test/test_wardrobe.py", import.meta.url));
const ready = hasPython("numpy, scipy, PIL");

describe.skipIf(!ready)("the whole garments of Seki (Python with scipy and Pillow)", () => {
  it.each(["Shirt", "Trousers", "Boots", "Jacket", "Sewing"])("%s: every measure from both sides", (part) => {
    const run = spawnSync("python3", ["-I", TEST, part], { encoding: "utf8" });
    expect(run.status, run.stderr).toBe(0);
  });
});
