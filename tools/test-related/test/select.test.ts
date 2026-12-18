import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { selectRelated } from "../src/select.ts";

const root = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();

/** A throwaway checkout with `files` tracked, for `fn`. */
const withCheckout = (files: Record<string, string>, fn: (dir: string) => void): void => {
  const dir = mkdtempSync(join(tmpdir(), "test-related-"));
  try {
    for (const [f, text] of Object.entries(files)) {
      mkdirSync(dirname(join(dir, f)), { recursive: true });
      writeFileSync(join(dir, f), text);
    }
    execFileSync("git", ["init", "-q"], { cwd: dir });
    execFileSync("git", ["add", "."], { cwd: dir });
    fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};

describe("the tests near a change in this checkout (test:related)", () => {
  // G-1532: the golden tests import the simulation through its index, a hub the walk stops at, so a
  // change to a system left them to CI (ADR-0116 6c2 changed both files without the Tessen's chase).
  it("runs the simulation's golden tests for a change to any of its systems", () => {
    for (const file of ["packages/sim/src/systems/combat-system.ts", "packages/sim/src/systems/index.ts"]) {
      const { chosen } = selectRelated(root, [file]);
      expect(chosen, file).toEqual(expect.arrayContaining(["packages/sim/test/determinism.test.ts", "packages/sim/test/reinforcement-sidestep.test.ts"]));
    }
  });

  // G-1533: the core's index has over a thousand tests near it, all of rank 1 or more like the golden
  // ones, so the limit cut the golden ones off by their names.
  it("runs every golden test it reaches past the limit, which caps only the rest", () => {
    const files: Record<string, string> = { "packages/p/src/index.ts": "", "packages/p/test/zz-golden.test.ts": `import "../src";\nexpect(h).toBe("9fb8c152");` };
    for (const n of [1, 2, 3, 4]) files[`packages/p/test/a${n}.test.ts`] = `import "../src";`;
    withCheckout(files, (dir) => {
      const { tests, chosen } = selectRelated(dir, ["packages/p/src/index.ts"], { depth: 3, hub: 20, max: 2 });
      expect(tests).toHaveLength(5);
      expect(chosen).toEqual(["packages/p/test/a1.test.ts", "packages/p/test/a2.test.ts", "packages/p/test/zz-golden.test.ts"]);
    });
    const { chosen } = selectRelated(root, ["packages/core/src/index.ts"]);
    expect(chosen).toEqual(expect.arrayContaining(["packages/sim/test/determinism.test.ts", "packages/sim/test/reinforcement-sidestep.test.ts"]));
    expect(chosen.length).toBeGreaterThan(40);
  });
});
