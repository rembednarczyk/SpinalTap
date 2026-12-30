import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, symlinkSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";
import { worktreePorts } from "../src/copies.ts";

/**
 * G-2219: `pnpm mutate` and `pnpm dowod` change a file on the disk of a copy that keeps Vitest's cache of
 * transformed modules (`node_modules/.vitest-cache`) from run to run, so the cache has to tell the change by the
 * file's text, not by its date or length. A real Vitest here, as a new version of it may change that key. What the
 * key does not see is a text a plugin puts in the file's place: `docs/agenci-kroki/dowod.md`.
 */
const root = fileURLToPath(new URL("../../../", import.meta.url));
const dir = mkdtempSync(join(tmpdir(), "dowod-swap-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("a file changed between two runs in one copy", () => {
  it("is what the next run tests, with the same date and length as the old one", async () => {
    for (const d of ["node_modules/.bin", "out", "work"]) mkdirSync(join(dir, d), { recursive: true });
    symlinkSync(join(root, "node_modules/vitest"), join(dir, "node_modules/vitest"));
    symlinkSync(join(root, "node_modules/vitest/vitest.mjs"), join(dir, "node_modules/.bin/vitest"));
    writeFileSync(join(dir, "package.json"), '{ "name": "swap", "private": true, "type": "module" }');
    writeFileSync(join(dir, "vitest.config.mjs"), 'export default { test: { include: ["*.test.js"] } };');
    writeFileSync(join(dir, "a.test.js"), 'import { expect, it } from "vitest";\nimport { N } from "./a.js";\nit("N", () => expect(N).toBe(3));\n');
    const source = join(dir, "a.js");
    writeFileSync(source, "export const N = 3;\n");
    const { atime, mtime } = statSync(source);
    const ports = worktreePorts({ root, sha: "0".repeat(40), out: join(dir, "out"), work: join(dir, "work"), timeoutS: 9 });
    const run = async (tag: string): Promise<string> => {
      const o = await ports.runTests({ dir }, ["a.test.js"], tag);
      return `${o.result} ${o.failed.join()}${o.note}`;
    };
    expect(await run("before"), readFileSync(join(dir, "out/before.log"), "utf8")).toBe("przechodzi ");
    expect(existsSync(join(dir, "node_modules/.vitest-cache"))).toBe(true); // the run did leave its modules there
    writeFileSync(source, "export const N = 4;\n");
    utimesSync(source, atime, mtime);
    expect(await run("after")).toBe("pada a.test.js > N: AssertionError: expected 4 to be 3 // Object.is equality");
  });
});
