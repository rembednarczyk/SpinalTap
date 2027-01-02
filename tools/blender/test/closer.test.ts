import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { hasPython } from "./python.ts";

/*
 * The heroine's work clothes brought to her body (`closer.py`, ADR-0132): the room they have in the game's file and the rules of the move.
 * In CI: the job "Models in Python".
 */
const TEST = fileURLToPath(new URL("../characters/test/test_closer.py", import.meta.url));
const ready = hasPython("numpy, scipy, PIL");

describe.skipIf(!ready)("the room of Seki's clothes over her body (Python with scipy and Pillow)", () => {
  it.each(["Room", "Collar", "Stand", "Move", "Rise"])("%s", (part) => {
    const run = spawnSync("python3", ["-I", TEST, part], { encoding: "utf8" });
    expect(run.status, run.stderr).toBe(0);
  });
});
