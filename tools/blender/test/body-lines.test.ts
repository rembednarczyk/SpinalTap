import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { hasPython } from "./python.ts";

/*
 * The drawing of joints, bones and muscles on the heroine's body (ADR-0132 E14a2): where each patch and line lies, where the shade begins, and that
 * the bust and the front of the hips have none. What her file has to keep of it is in `packages/engine/test/base-layer.test.ts`.
 * In CI: the job "Models in Python".
 */
const TESTS = fileURLToPath(new URL("../characters/test/", import.meta.url));
const ready = hasPython("numpy, scipy, PIL");

describe.skipIf(!ready)("the drawing on Seki's body (Python with scipy and Pillow)", () => {
  it.each(["test_body_lines.py", "test_body_light.py"])("%s: every frame, patch, line and edge of shade from both sides", (file) => {
    const run = spawnSync("python3", ["-I", TESTS + file], { encoding: "utf8" });
    expect(run.status, run.stderr).toBe(0);
  });
});
