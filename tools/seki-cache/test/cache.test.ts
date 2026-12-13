import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { type CacheSpec, cacheFiles, cacheKey, cachePut, hitLine, pruneCache, remember, rememberAsync, toolVersion, treeOf, workTreeOf } from "../src/cache.ts";

let repo: string;
let dir: string;
const git = (...args: string[]): string => {
  const r = spawnSync("git", args, { cwd: repo, encoding: "utf8" });
  if (r.status !== 0) throw new Error(`git ${args.join(" ")}: ${r.stderr}`);
  return r.stdout.trim();
};
const put = (file: string, text: string): void => {
  mkdirSync(join(repo, file, ".."), { recursive: true });
  writeFileSync(join(repo, file), text);
};
const commit = (msg: string): void => {
  git("add", "-A");
  git("-c", "user.name=t", "-c", "user.email=t@t", "commit", "-qm", msg);
};

beforeEach(() => {
  const base = mkdtempSync(join(tmpdir(), "seki-cache-test-"));
  repo = join(base, "repo");
  dir = join(base, "cache");
  mkdirSync(repo);
  git("init", "-q", "-b", "main");
  put("packages/sim/a.ts", "export const a = 1;\n");
  put("tools/probe/src/probe.ts", "export const probe = 1;\n");
  put("docs/x.md", "x\n");
  commit("one");
});
afterEach(() => rmSync(join(repo, ".."), { recursive: true, force: true }));

/** A computation that counts its calls: the stand-in for a probe's base. */
const counter = () => {
  let calls = 0;
  return { compute: () => ({ rows: [1, 2, 3], call: ++calls }), calls: () => calls };
};
const specOf = (over: Partial<CacheSpec> = {}): CacheSpec => ({
  tool: "probe",
  tree: treeOf(repo, "HEAD", ["packages"]),
  version: toolVersion([join(repo, "tools/probe/src")]),
  args: { family: "dips" },
  dir,
  ...over,
});

describe("seki-cache", () => {
  it("does not work out the base a second time for the same tree, version and arguments", () => {
    const c = counter();
    const first = remember(specOf(), c.compute);
    const second = remember(specOf(), c.compute);
    expect(c.calls()).toBe(1);
    expect(first.hit).toBe(false);
    expect(second).toEqual({ value: first.value, hit: true, key: first.key });
    expect(hitLine(second.key!)).toBe(`baza: z pamięci ${second.key!.slice(0, 8)}`);
  });

  it("hits after a commit that changes no path of the key (a merge, a docs commit), misses after one that does", () => {
    const c = counter();
    remember(specOf(), c.compute);
    put("docs/x.md", "y\n");
    commit("docs");
    remember(specOf(), c.compute);
    expect(c.calls()).toBe(1);
    expect(treeOf(repo, "HEAD")).not.toBe(treeOf(repo, "HEAD~1"));
    put("packages/sim/a.ts", "export const a = 2;\n");
    commit("code");
    remember(specOf(), c.compute);
    expect(c.calls()).toBe(2);
  });

  it("works it out again when a file of the tool changes", () => {
    const c = counter();
    remember(specOf(), c.compute);
    put("tools/probe/src/probe.ts", "export const probe = 2;\n");
    remember(specOf(), c.compute);
    put("tools/probe/src/new.ts", "export {};\n");
    remember(specOf(), c.compute);
    expect(c.calls()).toBe(3);
  });

  it("works it out again for other arguments, and with --bez-pamieci (and writes it anew)", () => {
    const c = counter();
    remember(specOf(), c.compute);
    remember(specOf({ args: { family: "mirror" } }), c.compute);
    expect(c.calls()).toBe(2);
    const forced = remember(specOf({ off: true }), c.compute);
    expect(c.calls()).toBe(3);
    expect(remember(specOf(), c.compute).value).toEqual(forced.value);
    expect(c.calls()).toBe(3);
  });

  it("ignores a broken or foreign entry and works it out again", () => {
    const c = counter();
    const first = remember(specOf(), c.compute);
    const file = join(dir, "probe", `${first.key}.json`);
    writeFileSync(file, '{"format":1,"key":"');
    expect(remember(specOf(), c.compute).hit).toBe(false);
    writeFileSync(file, JSON.stringify({ format: 1, key: "other", value: 7 }));
    expect(remember(specOf(), c.compute).hit).toBe(false);
    const rows = (v: unknown) => Array.isArray((v as { rows?: unknown }).rows);
    writeFileSync(file, JSON.stringify({ format: 1, key: first.key, value: { nope: 1 } }));
    expect(remember(specOf(), c.compute, rows).hit).toBe(false);
    expect(c.calls()).toBe(4);
    expect(remember(specOf(), c.compute, rows).hit).toBe(true);
  });

  it("keeps no memory without a tree or with SEKI_CACHE off", async () => {
    const c = counter();
    expect(remember(specOf({ tree: null }), c.compute)).toMatchObject({ hit: false, key: null });
    expect(remember(specOf({ tree: null }), c.compute).hit).toBe(false);
    expect((await rememberAsync(specOf({ dir: null }), async () => c.compute())).key).toBeNull();
    expect(c.calls()).toBe(3);
    expect(existsSync(dir)).toBe(false);
  });

  it("gives the checkout's tree with its uncommitted and untracked files, the caller's index untouched", () => {
    const head = treeOf(repo, "HEAD", ["packages"]);
    expect(workTreeOf(repo, ["packages"])).toBe(head);
    put("docs/x.md", "changed\n");
    expect(workTreeOf(repo, ["packages"])).toBe(head);
    put("packages/sim/b.ts", "export const b = 1;\n");
    const dirty = workTreeOf(repo, ["packages"]);
    expect(dirty).not.toBe(head);
    expect(git("status", "--porcelain")).toContain("?? packages/sim/b.ts");
    commit("b");
    expect(treeOf(repo, "HEAD", ["packages"])).toBe(dirty);
    rmSync(join(repo, "packages"), { recursive: true });
    expect(workTreeOf(repo, ["packages"])).not.toBe(dirty);
    expect(treeOf(repo, "nope")).toBeNull();
  });

  it("writes atomically and trims the oldest entries past the size", async () => {
    for (const [i, family] of ["a", "b", "c"].entries()) {
      const s = specOf({ args: { family }, maxBytes: 1e9 });
      cachePut(s, "x".repeat(1000));
      const t = new Date(Date.now() - (3 - i) * 60_000);
      utimesSync(join(dir, "probe", `${cacheKey(s)}.json`), t, t);
    }
    expect(readdirSync(join(dir, "probe")).every((f) => f.endsWith(".json"))).toBe(true);
    writeFileSync(join(dir, "probe", "x.json.tmp-1-old"), "half");
    utimesSync(join(dir, "probe", "x.json.tmp-1-old"), new Date(0), new Date(0));
    const one = cacheFiles(dir).find((f) => !f.file.includes(".tmp-"))!.bytes;
    expect(pruneCache(dir, 2 * one)).toBe(2);
    const left = cacheFiles(dir).map((f) => f.file);
    expect(left).toEqual([join(dir, "probe", `${cacheKey(specOf({ args: { family: "c" } }))}.json`), join(dir, "probe", `${cacheKey(specOf({ args: { family: "b" } }))}.json`)]);
    const read = await rememberAsync(specOf({ args: { family: "b" }, maxBytes: 2 * one }), async () => "never");
    expect(read.value).toBe("x".repeat(1000));
  });
});
