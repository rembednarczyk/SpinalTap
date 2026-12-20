import { chmodSync, existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { calls, git, HERE, run, write, type Run } from "./pomoc.ts";
import { cleanup, fixture, type Fx, pushed } from "./repo.ts";

/**
 * `main-check.sh` and its step in `after-merge.sh` (20.12, #1970 and #1963 green apart, red main together, found
 * 40 min later) on the throwaway repositories of `repo.ts`, `pnpm` replaced by a stub that logs its directory, the
 * worker limit and its arguments, and answers green, red or after a pause.
 */

const CHECK = join(HERE, "..", "main-check.sh");
const AFTER = join(HERE, "..", "after-merge.sh");

afterEach(cleanup);

const PNPM = `#!/usr/bin/env bash
printf '%s\\t%s\\t%s\\n' "$(pwd -P)" "\${VITEST_MAX_WORKERS:-}" "$*" >>"$PNPM_STUB_LOG"
[ "$1" != install ] || exit 0
[ -z "\${PNPM_STUB_SLEEP:-}" ] || sleep "$PNPM_STUB_SLEEP"
if [ "\${PNPM_STUB:-green}" = red ]; then
  printf ' FAIL  packages/sim/test/x.test.ts > blok > test\\n FAIL  packages/sim/test/x.test.ts > inny\\n FAIL  packages/sim/test/y.test.ts\\n Test Files  2 failed | 1 passed (3)\\n'
  exit 1
fi
printf ' Test Files  3 passed (3)\\n'
`;

type Mx = Fx & { dir: string; pnpmLog: string; env: Record<string, string> };

/** The repositories of `repo.ts` with the `pnpm` stub beside the `gh` one and the check's worktree in the temp root. */
const stubbed = (fx: Fx): Mx => {
  writeFileSync(join(fx.stub, "bin", "pnpm"), PNPM);
  chmodSync(join(fx.stub, "bin", "pnpm"), 0o755);
  const dir = join(fx.root, "main-check");
  const pnpmLog = join(fx.root, "pnpm.log");
  return { ...fx, dir, pnpmLog, env: { ...fx.env, VITEST_MAX_WORKERS: "", MAIN_CHECK_DIR: dir, PNPM_STUB_LOG: pnpmLog, MAIN_CHECK_LOG: join(fx.root, "main-check.log") } };
};

/** A commit of the given files on origin's main; its full sha. */
const onMain = (fx: Fx, files: Record<string, string>): string => {
  for (const [f, t] of Object.entries(files)) write(join(fx.seed, f), t);
  git(fx.seed, "add", "-A");
  git(fx.seed, "commit", "-q", "-m", `main: ${Object.keys(files).join(" ")}`);
  git(fx.seed, "push", "-q", "origin", "main");
  return git(fx.seed, "rev-parse", "HEAD");
};

const check = (fx: Mx, args: string[], env: Record<string, string> = {}): Run => run("bash", [CHECK, ...args], fx.work, { ...fx.env, ...env });
const pnpmCalls = (fx: Mx): string[][] => (existsSync(fx.pnpmLog) ? readFileSync(fx.pnpmLog, "utf8").trimEnd().split("\n").map((l) => l.split("\t")) : []);

describe("main-check.sh", () => {
  it("skips a merge without package files, touching no worktree", () => {
    const fx = stubbed(fixture());
    const sha = onMain(fx, { "docs/a.md": "a\n", "tools/x.sh": "x\n" });
    const r = check(fx, [sha]);
    expect(r.status, r.stderr).toBe(0);
    expect(r.stdout).toBe(`main-check: ${sha.slice(0, 10)} pominięto, bez zmian w pakietach\n`);
    expect(pnpmCalls(fx)).toEqual([]);
    expect(existsSync(fx.dir)).toBe(false);
  });

  it("--dry-run names the install and the related tests of the merge's package files only", () => {
    const fx = stubbed(fixture());
    const sha = onMain(fx, { "docs/a.md": "a\n", "packages/sim/src/c.ts": "export const c = 3;\n", "packages/sim/test/dane/c.json": "{}\n" });
    const r = check(fx, ["--dry-run", sha]);
    expect(r.status, r.stderr).toBe(0);
    expect(r.stdout).toBe(
      `main-check: [dry-run] ${sha.slice(0, 10)} w ${fx.dir}: pnpm install --offline --frozen-lockfile; VITEST_MAX_WORKERS=2 timeout 1200 pnpm -s test:related packages/sim/src/c.ts packages/sim/test/dane/c.json\n`,
    );
    expect(pnpmCalls(fx)).toEqual([]);
    expect(existsSync(fx.dir)).toBe(false);
  });

  it("runs the related tests in its own detached worktree: green with the count, re-pointed at the next merge", () => {
    const fx = stubbed(fixture());
    const sha = onMain(fx, { "packages/sim/src/c.ts": "export const c = 3;\n" });
    const r = check(fx, [sha]);
    expect(r.status, r.stderr).toBe(0);
    expect(r.stdout).toBe(`main-check: ${sha.slice(0, 10)} zielone (3 plików testów, 1 plików pakietów); log ${fx.env.MAIN_CHECK_LOG}\n`);
    const dir = realpathSync(fx.dir);
    expect(pnpmCalls(fx)).toEqual([
      [dir, "", "install --offline --frozen-lockfile"],
      [dir, "2", "-s test:related packages/sim/src/c.ts"],
    ]);
    expect(git(fx.dir, "rev-parse", "HEAD")).toBe(sha);
    expect(git(fx.work, "rev-parse", "HEAD")).not.toBe(sha);
    const next = onMain(fx, { "packages/app/src/d.ts": "export const d = 4;\n" });
    const again = check(fx, [next], { VITEST_MAX_WORKERS: "4" });
    expect(again.status, again.stderr).toBe(0);
    expect(git(fx.dir, "rev-parse", "HEAD")).toBe(next);
    expect(pnpmCalls(fx).slice(-1)).toEqual([[dir, "4", "-s test:related packages/app/src/d.ts"]]);
  });

  it("ends red with code 12 naming each failing test file once and the log", () => {
    const fx = stubbed(fixture());
    const sha = onMain(fx, { "packages/sim/src/c.ts": "export const c = 3;\n" });
    const r = check(fx, [sha], { PNPM_STUB: "red" });
    expect(r.status, r.stderr).toBe(12);
    expect(r.stdout).toBe(
      `main-check: ${sha.slice(0, 10)} CZERWONE: packages/sim/test/x.test.ts packages/sim/test/y.test.ts; log ${fx.env.MAIN_CHECK_LOG}\n`,
    );
    expect(readFileSync(fx.env.MAIN_CHECK_LOG, "utf8")).toContain("Test Files  2 failed | 1 passed (3)");
  });

  it("ends with code 13 past MAIN_CHECK_TIMEOUT and green within it", () => {
    const fx = stubbed(fixture());
    const sha = onMain(fx, { "packages/sim/src/c.ts": "export const c = 3;\n" });
    const late = check(fx, [sha], { PNPM_STUB_SLEEP: "3", MAIN_CHECK_TIMEOUT: "1" });
    expect(late.status, late.stderr).toBe(13);
    expect(late.stdout).toMatch(/^main-check: [0-9a-f]{10} PRZEKROCZONY CZAS \(1 s\) testów powiązanych 1 plików pakietów; log /);
    const inTime = check(fx, [sha], { PNPM_STUB_SLEEP: "1", MAIN_CHECK_TIMEOUT: "6" });
    expect(inTime.status, inTime.stderr).toBe(0);
  });

  it("refuses a bad argument, an unknown commit and the orchestrator's own checkout with code 2; --help does nothing", () => {
    const fx = stubbed(fixture());
    const sha = onMain(fx, { "packages/sim/src/c.ts": "export const c = 3;\n" });
    for (const args of [[], ["xyz"], ["--zle", sha], [sha, sha], ["abcdef1234"]]) expect(check(fx, args).status, args.join(" ")).toBe(2);
    // The sha's length both sides of 7-40: a 6- and a 41-character one refused by form, the 7-character one checked.
    for (const bad of [sha.slice(0, 6), `${sha}0`]) expect(check(fx, [bad]).stderr).toContain("sha to 7-40 znaków hex");
    expect(check(fx, [sha.slice(0, 7), "--dry-run"]).status).toBe(0);
    const own = check(fx, [sha], { MAIN_CHECK_DIR: fx.work });
    expect(own.status).toBe(2);
    expect(own.stderr).toContain("katalog orkiestratora");
    const other = join(fx.root, "inny");
    mkdirSync(other);
    expect(check(fx, [sha], { MAIN_CHECK_DIR: other }).status).toBe(2);
    expect(git(fx.work, "rev-parse", "HEAD")).not.toBe(sha);
    const h = check(fx, ["--help"]);
    expect(h.status).toBe(0);
    expect(h.stdout).toMatch(/Użycie: pnpm main-check /);
    expect(pnpmCalls(fx)).toEqual([]);
  });
});

describe("after-merge.sh: main-check after the merge", () => {
  /** PR #42 pushed and merged by the stub as the given commit on main; no open PRs. */
  const merged = (files: Record<string, string>): Mx & { sha: string } => {
    const fx = stubbed(pushed());
    const sha = onMain(fx, files);
    writeFileSync(join(fx.stub, "merge.json"), JSON.stringify({ sha, merged: true }));
    writeFileSync(join(fx.stub, "open.json"), "[]");
    writeFileSync(join(fx.stub, "files.json"), JSON.stringify(Object.keys(files).map((filename) => ({ filename }))));
    return { ...fx, sha };
  };
  const after = (fx: Mx, args: string[], env: Record<string, string> = {}): Run => run("bash", [AFTER, ...args, "42"], fx.work, { ...fx.env, ...env });

  it("checks main at the merge's sha as its last line, and with a red main ends with 12 after the other steps", () => {
    const fx = merged({ "packages/sim/src/c.ts": "export const c = 3;\n" });
    const ok = after(fx, []);
    expect(ok.status, ok.stderr).toBe(0);
    const lines = ok.stdout.trimEnd().split("\n");
    expect(lines[0]).toMatch(new RegExp(`^merge-pr: PR #42 scalony squash, sha ${fx.sha} `));
    expect(lines.at(-1)).toBe(`after-merge: main-check: ${fx.sha.slice(0, 10)} zielone (3 plików testów, 1 plików pakietów); log ${fx.env.MAIN_CHECK_LOG}`);
    expect(git(fx.dir, "rev-parse", "HEAD")).toBe(fx.sha);
    writeFileSync(fx.env.ORKIESTRACJA_DZIENNIK, "# Dziennik\n");
    const red = after(fx, ["--journal"], { PNPM_STUB: "red" });
    expect(red.status, red.stderr).toBe(12);
    expect(red.stdout.trimEnd().split("\n").at(-1)).toMatch(/^after-merge: main-check: [0-9a-f]{10} CZERWONE: packages\/sim\/test\/x\.test\.ts /);
    expect(readFileSync(fx.env.ORKIESTRACJA_DZIENNIK, "utf8")).toContain("Scalone #42");
    expect(red.stderr).toContain("after-merge: MAIN CZERWONY po scaleniu #42");
  });

  it("a red main wins over a stale status (12 before 11); main-check bez wyniku is 13", () => {
    const fx = merged({ "packages/sim/src/c.ts": "export const c = 3;\n" });
    const reg = join(fx.root, "reg");
    write(join(reg, "docs/glitches.md"), "### G-1501 b\n- Status: w PR #42\n");
    const both = after(fx, ["--registry", reg, "--no-auto-g"], { PNPM_STUB: "red" });
    expect(both.status, both.stderr).toBe(12);
    expect(both.stderr).toContain("ZALEGŁY STATUS po scaleniu #42: G-1501");
    expect(after(fx, ["--registry", reg, "--no-auto-g"]).status).toBe(11);
    const late = after(fx, [], { PNPM_STUB_SLEEP: "3", MAIN_CHECK_TIMEOUT: "1" });
    expect(late.status, late.stderr).toBe(13);
    expect(late.stderr).toContain("main-check bez wyniku po scaleniu #42 (kod 13)");
  });

  it("--no-main-check skips it, --dry-run only names it, a stop before it lists it in „zostało”", () => {
    const fx = merged({ "packages/sim/src/c.ts": "export const c = 3;\n" });
    const off = after(fx, ["--no-main-check"]);
    expect(off.status, off.stderr).toBe(0);
    expect(off.stdout).not.toContain("main-check");
    const dry = after(fx, ["--dry-run"]);
    expect(dry.status, dry.stderr).toBe(0);
    expect(dry.stdout.trimEnd().split("\n").at(-1)).toBe("after-merge: [dry-run] main-check: pnpm main-check <sha scalenia>");
    expect(pnpmCalls(fx)).toEqual([]);
    writeFileSync(fx.env.ORKIESTRACJA_WSTRZYMANE, "42|NIE PRZYJĘTE: x|20.12 21:00 UTC\n");
    const held = after(fx, []);
    expect(held.status).toBe(10);
    expect(held.stderr).toContain("after-merge: zostało: scalenie noc odświeżenie main main-check");
    expect(calls(fx).filter((c) => c.m === "PUT")).toHaveLength(1);
  });
});
