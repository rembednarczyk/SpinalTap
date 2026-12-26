import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { encodeSpec, joinParts, machinesFor, PER_MACHINE_MIN, type Part } from "../src/ci.ts";
import { git } from "../src/copies.ts";
import { agrees, outcomeOf, type MutationRow } from "../src/outcome.ts";
import { BRANCH, MACHINES_DEFAULT, partOf, repoOf, sendCommit, unpack } from "../src/remote.ts";
import { inOrder, keptRow, withoutKept, type Earlier } from "../src/since.ts";
import { keyOf, parseSpec, type Mutation, type Spec } from "../src/spec.ts";

/** `pnpm mutate --ci` and `--po` (decision of the user 26.12): the parts, their join, and the rows a later round keeps. */

const mutation = (name: string, over: Partial<Mutation> = {}): Mutation => ({ name, file: `src/${name}.ts`, text: "a", replacement: "b", tests: [`t/${name}.test.ts`], expected: "pada", ...over });
const spec = (...names: string[]): Spec => ({ description: "opis", mutations: names.map((n) => mutation(n)) });
const FALLS = { ...outcomeOf(null, undefined), result: "pada" as const, note: "" };
const row = (m: Mutation, over: Partial<MutationRow> = {}): MutationRow => ({ name: m.name, file: m.file, expected: m.expected, outcome: FALLS, baselineFails: [], seconds: 3, tests: m.tests, key: keyOf(m), ...over });

describe("the mutations on GitHub's machines", () => {
  it("sends the same mutations, the marks of the automatic ones and the missing tests with them", () => {
    const s: Spec = { description: "ó", mutations: [mutation("a"), mutation("LIMIT ×3", { tests: [], auto: { constant: "LIMIT", side: "×3" } }), mutation("c", { expected: "przechodzi" })] };
    expect(parseSpec(unpack(encodeSpec(s)))).toEqual({ spec: s });
  });

  it("gives every mutation to one machine, and joins the rows in the file's order", () => {
    const s = spec("a", "b", "c", "d", "e");
    const parts = [1, 2].map((k): Part => ({ rows: partOf(s.mutations, k, 2).map((m) => row(m)), stopped: null }));
    expect(parts.map((p) => p.rows.map((r) => r.name))).toEqual([["a", "c", "e"], ["b", "d"]]);
    expect(joinParts(s, parts)).toEqual({ rows: s.mutations.map((m) => row(m)), stopped: null });
  });

  it("counts the mutations of a machine that broke or stopped as errors", () => {
    const s = spec("a", "b", "c", "d");
    const r = joinParts(s, [null, { rows: [row(s.mutations[1]!)], stopped: "pierwsza mutacja bez wyniku testów" }]);
    expect(r.rows.map((x) => [x.name, x.outcome.result, agrees(x)])).toEqual([["a", "błąd", false], ["b", "pada", true], ["c", "błąd", false], ["d", "błąd", false]]);
    expect(r.rows[0]!.outcome.note).toMatch(/^część 1\/2: maszyna bez wyniku/);
    expect(r.stopped).toBe("część 2/2: pierwsza mutacja bez wyniku testów");
  });

  it("takes no more machines than the list is worth", () => {
    expect([1, PER_MACHINE_MIN, PER_MACHINE_MIN + 1, 1000].map((n) => machinesFor(n, MACHINES_DEFAULT))).toEqual([1, 1, 2, MACHINES_DEFAULT]);
  });

  it("reads the repository from the remote's address, through the proxy as well", () => {
    for (const url of ["https://github.com/o/r.git", "git@github.com:o/r", "http://local@127.0.0.1:123/git/o/r\n"]) expect(repoOf(url)).toBe("o/r");
    expect(() => repoOf("r")).toThrow("ORKIESTRACJA_REPO");
  });

  it("matches the workflow: its inputs, the run's name and the artifacts, with read access only", () => {
    const yml = readFileSync(new URL("../../../.github/workflows/mutate.yml", import.meta.url), "utf8");
    for (const part of ["run-name: Mutacje ${{ inputs.znak }}", "name: mutacje-${{ matrix.czesc }}", "ref: ${{ inputs.sha }}", "fromJSON(inputs.czesci)", '--czesc "$CZESC/$n"']) expect(yml).toContain(part);
    expect([...yml.slice(0, yml.indexOf("permissions:")).matchAll(/^ {6}(\w+):$/gm)].map((m) => m[1])).toEqual(["sha", "znak", "czesci", "lista"]);
    expect(yml).toMatch(/^permissions:\n {2}contents: read\n\n/m);
    // An input inside a script's text would run as code.
    const scripts = yml.split("\n").filter((l) => /\$\{\{.*inputs\./.test(l)).map((l) => l.trim().split(":")[0]);
    expect(scripts).toEqual(["run-name", "czesc", "ref", "LISTA", "CZESCI"]);
  });
});

describe("the commit on its way to the machines", () => {
  const scratch = mkdtempSync(join(tmpdir(), "seki-mutacje-"));
  afterAll(() => rmSync(scratch, { recursive: true, force: true }));

  it("adds each commit to the one branch by a fast-forward, also one that shares no line with the last", () => {
    const [far, root] = [join(scratch, "far.git"), join(scratch, "root")];
    git(scratch, "init", "-q", "--bare", far);
    git(far, "config", "receive.denyNonFastForwards", "true");
    git(far, "config", "receive.denyDeletes", "true");
    git(scratch, "init", "-q", root);
    git(root, "config", "user.email", "t@example.com");
    git(root, "config", "user.name", "t");
    git(root, "remote", "add", "origin", far);
    const commit = (text: string): string => {
      writeFileSync(join(root, "a.txt"), text);
      git(root, "add", "-A");
      git(root, "commit", "-q", "-m", text);
      return git(root, "rev-parse", "HEAD").trim();
    };
    const base = commit("base");
    const one = commit("one");
    git(root, "checkout", "-q", "--detach", base);
    const two = commit("two");
    for (const sha of [one, two, one]) sendCommit(root, sha);
    expect(git(far, "for-each-ref", "--format=%(refname:short)").trim()).toBe(BRANCH);
    expect(git(far, "log", "--format=%H", BRANCH).split("\n")).toEqual(expect.arrayContaining([base, one, two]));
    expect(git(far, "rev-parse", `${BRANCH}^@`).trim().split("\n")).toEqual([one, two]); // the third call had nothing to add
    expect(git(far, "show", `${BRANCH}:a.txt`)).toBe("two");
    expect(git(root, "status", "--porcelain")).toBe("");
  });
});

describe("the rows a later round keeps (--po)", () => {
  const m = mutation("a");
  const earlier = (over: Partial<MutationRow> = {}): Earlier[] => [{ sha: "s1", rows: [row(m, over)] }];
  const none = (): string[] => [];

  it("keeps a row that agreed, of the same mutation, with its file and tests as they were", () => {
    expect(keptRow(m, earlier(), () => ["src/other.ts", "t/a.test.ts.snap"])).toMatchObject({ name: "a", from: "s1", outcome: FALLS });
    expect(keptRow({ ...m, name: "inna nazwa" }, earlier(), none)?.name).toBe("inna nazwa");
  });

  it("runs again a mutation that did not agree, changed, or whose file or test changed", () => {
    expect(keptRow(m, earlier({ outcome: { ...FALLS, result: "przechodzi" } }), none)).toBeNull();
    expect(keptRow({ ...m, replacement: "c" }, earlier(), none)).toBeNull();
    expect(keptRow({ ...m, tests: ["t/b.test.ts"] }, earlier(), none)).toBeNull();
    expect(keptRow(m, earlier(), () => ["src/a.ts"])).toBeNull();
    expect(keptRow(m, earlier(), () => ["t/a.test.ts"])).toBeNull();
    expect(keptRow(m, earlier({ tests: ["t"] }), () => ["t/deep/x.test.ts"])).toBeNull();
    expect(keptRow(m, [{ sha: "s0", rows: [{ ...row(m), key: undefined }] } as unknown as Earlier], none)).toBeNull(); // a result of the older tool
  });

  it("compares with the commit the row ran on, not with the one that kept it", () => {
    const asked: string[] = [];
    keptRow(m, earlier({ from: "s0" }), (from) => (asked.push(from), []));
    expect(asked).toEqual(["s0"]);
  });

  it("splits the spec and puts the rows back in its order", () => {
    const s = spec("a", "b", "c");
    const kept = withoutKept(s, [{ sha: "s1", rows: [row(s.mutations[0]!), row(s.mutations[1]!), row(s.mutations[2]!)] }], () => ["src/b.ts"]);
    expect(kept.spec.mutations.map((x) => x.name)).toEqual(["b"]);
    expect(inOrder(s, [row(s.mutations[1]!)], kept.kept).map((r) => [r.name, r.from])).toEqual([["a", "s1"], ["b", undefined], ["c", "s1"]]);
  });
});
