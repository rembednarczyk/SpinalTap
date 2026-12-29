import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { isTest } from "../src/graph.ts";
import { readersOf, readingTests } from "../src/readers.ts";
import { root, withCheckout } from "./checkout.ts";

/** Tests that list a directory they made themselves, or name the call only: no change of the repository reaches them so. */
const OWN: readonly string[] = [
  "tools/character-preview/test/blind.test.ts",
  "tools/gates/test/heavy-queue.test.ts",
  "tools/gates/test/memory.test.ts",
  "tools/orkiestracja/test/night-board-state.test.ts",
  "tools/orkiestracja/test/registry-after-merge.test.ts",
  "tools/osm-import/test/tile-files.test.ts",
  "tools/seki-cache/test/cache.test.ts",
  "tools/shots/test/shots-cache.test.ts",
  "tools/test-time/test/attempts.test.ts",
];

/** `GAME_MODEL_FILES` (packages/engine/test/game-models.ts) is the list of the character files. */
const LISTS = /\b(?:readdirSync|globSync)\(|"ls-files"|\bGAME_MODEL_FILES\b/;

describe("the tests that read a directory (test:related, G-1888)", () => {
  const tracked = execFileSync("git", ["ls-files", "-co", "--exclude-standard"], { cwd: root, encoding: "utf8", maxBuffer: 64 << 20 }).split("\n");
  const { readers, guards } = readersOf(root);
  const listed = readers.flatMap((r) => r.tests);

  // A new one joins `data/readers.json` with the directory it reads, or OWN when the directory is its own.
  it("are all in the list, or list a directory of their own", () => {
    const lists = tracked.filter((f) => /^(?:packages|tools)\//.test(f) && isTest(f) && LISTS.test(readFileSync(join(root, f), "utf8")));
    expect(lists.length).toBeGreaterThan(30);
    expect(lists.filter((f) => !listed.includes(f) && !OWN.includes(f))).toEqual([]);
    expect(OWN.filter((f) => !lists.includes(f) || listed.includes(f))).toEqual([]);
  });

  it("names tests and places that are there", () => {
    const files = new Set(tracked);
    expect([...listed, ...guards].filter((t) => !files.has(t))).toEqual([]);
    for (const { reads } of readers) expect(tracked.some((f) => new RegExp(reads).test(f)), reads).toBe(true);
  });

  it("stand for a change under their place alone, each once, and only where the test is in the checkout", () => {
    const test = "tools/a/test/list.test.ts";
    const list = { readers: [{ reads: "^data/", tests: [test, "tools/a/test/gone.test.ts"] }, { reads: "\\.py$", tests: [test] }], guards: [] };
    withCheckout({ [test]: "" }, (dir) => {
      expect(readingTests(dir, list, ["data/a.py", "docs/x.md"])).toEqual([test]);
      expect(readingTests(dir, list, ["docs/data/a.json"])).toEqual([]);
      expect(readersOf(dir)).toEqual({ readers: [], guards: [] });
    });
  });
});
