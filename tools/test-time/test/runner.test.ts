import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { expect, it } from "vitest";

const dir = join(import.meta.dirname, "fixtures/setup-each");
const vitest = join(import.meta.dirname, "../../../node_modules/vitest/vitest.mjs");

it("cleans up after each file of a worker under `vitest related`, as a pull request runs (G-2267)", () => {
  const files = ["one", "two", "three"].map((name) => join(dir, `${name}.case.ts`));
  const args = [vitest, "related", "--run", "--config", join(dir, "vitest.config.ts"), ...files];
  const run = spawnSync(process.execPath, args, { cwd: dir, encoding: "utf8", env: { ...process.env, NO_COLOR: "1" } });
  // The first file's clean-up ran without our runner as well: the third is the one that found the second's value.
  expect(run.stdout + run.stderr).toMatch(/Tests +3 passed \(3\)/);
});
