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

  // G-1556: an asset imports nothing and nothing imports it, so a change to vehicle-props.glb alone
  // ran no test, and car-seat-model.test.ts, which reads it from the disk, failed only in CI.
  it("runs the tests that read a changed asset from the disk, by its name in their text", () => {
    const { code, chosen } = selectRelated(root, ["packages/app/public/city/vehicle-props.glb"]);
    expect(code).toEqual([]);
    expect(chosen).toEqual(expect.arrayContaining(["packages/engine/test/car-seat-model.test.ts", "packages/engine/test/vehicle-props.test.ts", "packages/engine/test/vehicle-wheels.test.ts"]));
    const files: Record<string, string> = {
      "packages/a/public/city/car.glb": "",
      "packages/a/src/models.ts": `export const url = "city/car.glb";`,
      "packages/a/test/models.test.ts": `import "../src/models";`,
      "packages/a/test/reads.test.ts": `const bytes = file("car.glb");`,
      "packages/a/test/path.test.ts": `readFileSync(new URL("../public/city/car.glb", import.meta.url));`,
      "packages/a/test/other-dir.test.ts": `readFileSync("other/car.glb");`,
      "packages/a/test/longer-name.test.ts": `readFileSync("city/old-car.glb");`,
      "packages/a/test/other-file.test.ts": `readFileSync("city/car.glb.import");`,
      "tools/t/test/pieces.ts": "export const glb = `${dir}/car.glb`;",
      "tools/t/test/pieces.test.ts": `import "./pieces";`,
    };
    withCheckout(files, (dir) => {
      expect(selectRelated(dir, ["packages/a/public/city/car.glb"]).chosen).toEqual(["packages/a/test/path.test.ts", "packages/a/test/reads.test.ts", "tools/t/test/pieces.test.ts"]);
      // A change to the code alone chooses as before: the runtime's URL is not a read from the disk.
      expect(selectRelated(dir, ["packages/a/src/models.ts"]).chosen).toEqual(["packages/a/test/models.test.ts"]);
    });
  });
});
