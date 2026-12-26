import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import type { VitestReport } from "../../test-rerun/src/classify.ts";
import { autoMutations, candidatesOf } from "../src/auto.ts";
import { worktreePorts } from "../src/copies.ts";
import { outcomeOf } from "../src/outcome.ts";
import { runMutations, type Ports } from "../src/runs.ts";
import { constantUsers, type Constant } from "../src/users.ts";

/**
 * G-1814: the tests of an automatic threshold mutation are those near the constant's file and those
 * near the files that use it by name. RAM_SPEED of `police-ram.ts` (G-1809): its users' tests
 * (`crash-deeds.test.ts`) were not run, so both of its mutations passed.
 */

const scratch = mkdtempSync(join(tmpdir(), "dowod-users-"));
afterAll(() => rmSync(scratch, { recursive: true, force: true }));

const git = (cwd: string, ...args: string[]): void => {
  const r = spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", ...args], { cwd, encoding: "utf8" });
  if (r.status !== 0) throw new Error(r.stderr);
};

const PASSED: VitestReport = {
  success: true,
  numTotalTests: 1,
  testResults: [{ name: "/t.test.ts", status: "passed", message: null, assertionResults: [{ fullName: "t", status: "passed", failureMessages: [] }] }],
};

const LIMIT: Constant = { file: "packages/x/src/a.ts", name: "LIMIT" };

describe("the users of a constant by name", () => {
  it("takes an import of it, through re-exports too, and of the module as a namespace naming it; not another name, nor a re-export alone", () => {
    const sources = new Map([
      ["packages/x/src/a.ts", "export const LIMIT = 4;\nexport const OTHER = 1;\n"],
      ["packages/x/src/b.ts", 'import {\n  OTHER,\n  LIMIT,\n} from "./a";\nexport const b = LIMIT + OTHER;\n'],
      ["packages/x/src/c.ts", 'import { OTHER } from "./a";\nexport const c = OTHER;\n'],
      ["packages/x/src/index.ts", 'export * from "./a";\nexport { b } from "./b";\n'],
      ["packages/x/src/d.ts", 'import { LIMIT as L } from "./index.ts";\nexport const d = L;\n'],
      ["packages/x/src/e.ts", 'import * as a from "./a";\nexport const e = a.LIMIT;\n'],
      ["packages/x/src/f.ts", 'import * as a from "./a";\nexport const f = a.OTHER;\n'],
      ["packages/x/test/g.test.ts", 'import { LIMIT } from "../src";\n'],
      ["packages/y/src/h.ts", 'import { LIMIT } from "./a";\n'],
      ["packages/x/src/i.ts", 'export function i() {\n  return 1\n}\nimport def, { LIMIT } from "./a";\n'],
    ]);
    expect(constantUsers(sources, LIMIT)).toEqual(["packages/x/src/b.ts", "packages/x/src/d.ts", "packages/x/src/e.ts", "packages/x/src/i.ts", "packages/x/test/g.test.ts"]);
  });

  it("runs the test of a file that uses the constant when the walk from its file stops before it (the real port)", () => {
    // `b.ts` uses LIMIT and has more importers than a hub's limit (20): the walk from `a.ts` stops at it.
    const repo = join(scratch, "hub");
    const files: Record<string, string> = {
      "packages/x/src/a.ts": "export const LIMIT = 4;\n",
      "packages/x/src/b.ts": 'import { LIMIT } from "./a";\nexport const ok = (n: number) => n < LIMIT;\n',
      "packages/x/test/b.test.ts": 'import { ok } from "../src/b";\n',
    };
    for (let i = 0; i < 21; i++) files[`packages/x/src/u${i}.ts`] = 'import { ok } from "./b";\n';
    for (const [p, text] of Object.entries(files)) {
      mkdirSync(join(repo, p, ".."), { recursive: true });
      writeFileSync(join(repo, p), text);
    }
    git(repo, "init", "-q");
    git(repo, "add", ".");
    const ports = worktreePorts({ root: repo, sha: "HEAD", out: scratch, work: scratch, timeoutS: 5 });
    expect(ports.relatedTests({ dir: repo }, [LIMIT.file])).toEqual([]);
    expect(ports.relatedTests({ dir: repo }, [LIMIT.file], [LIMIT])).toEqual(["packages/x/test/b.test.ts"]);
  });

  it("asks for the tests of the constant's users in the baseline and in each automatic mutation, not in one of the file", async () => {
    const asked: (readonly Constant[] | undefined)[] = [];
    const dir = join(scratch, "fake");
    mkdirSync(join(dir, "packages/x/src"), { recursive: true });
    const ports: Ports = {
      // The commit's file, unmutated, at the start and before each mutation.
      open: () => {
        writeFileSync(join(dir, LIMIT.file), "export const LIMIT = 4;\n");
        return { dir };
      },
      reset: () => writeFileSync(join(dir, LIMIT.file), "export const LIMIT = 4;\n"),
      close: () => undefined,
      relatedTests: (_c, _files, constants) => {
        asked.push(constants);
        return ["t.test.ts"];
      },
      runTests: async () => outcomeOf(PASSED, (p) => p.slice(1)),
      restore: () => undefined,
    };
    const [c] = candidatesOf([{ path: LIMIT.file, source: "export const LIMIT = 4;\n", changed: new Set([1]) }]);
    const own = { name: "own", file: LIMIT.file, text: "4", replacement: "5", tests: [], expected: "pada" as const };
    await runMutations({ description: "", mutations: [own, ...autoMutations([c!], [])] }, ports, { baseline: true });
    expect(asked).toEqual([[LIMIT], [], [LIMIT], [LIMIT]]);
  });
});
