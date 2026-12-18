import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { selectRelated } from "../src/select.ts";

const root = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();

describe("the tests near a change in this checkout (test:related)", () => {
  // G-1532: the golden tests import the simulation through its index, a hub the walk stops at, so a
  // change to a system left them to CI (ADR-0116 6c2 changed both files without the Tessen's chase).
  it("runs the simulation's golden tests for a change to any of its systems", () => {
    for (const file of ["packages/sim/src/systems/combat-system.ts", "packages/sim/src/systems/index.ts"]) {
      const { chosen } = selectRelated(root, [file]);
      expect(chosen, file).toEqual(expect.arrayContaining(["packages/sim/test/determinism.test.ts", "packages/sim/test/reinforcement-sidestep.test.ts"]));
    }
  });
});
