import { mkdtempSync, readFileSync, realpathSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { atrapa, calls, git, HERE, run, write, type Run } from "./pomoc.ts";

/**
 * `ci-wait.sh` (ADR-0122 P9) and `status.sh` (P10) with `gh` replaced by the stub in PATH: CI green, red with
 * the failed jobs' logs, running until the limit, no check-runs at all; the state block written into a file
 * with the rest of it untouched to the byte.
 */

const CI = join(HERE, "..", "ci-wait.sh");
const STATUS = join(HERE, "..", "status.sh");
const SHA = "a".repeat(40);

const dirs: string[] = [];
// Each test's repositories go right after it: all at once in afterAll took past the hook's 10 s on a loaded machine.
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

interface Fx {
  root: string;
  origin: string;
  work: string;
  stub: string;
  env: Record<string, string>;
}

/** A bare origin with main and the orchestrator's clone `work`; the stub answers PR #42 with head SHA. */
function fixture(): Fx {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "orkiestracja-ci-")));
  dirs.push(root);
  const origin = join(root, "origin.git");
  const work = join(root, "work");
  const stub = join(root, "stub");
  git(root, "init", "-q", "--bare", "-b", "main", origin);
  git(root, "clone", "-q", origin, work);
  git(work, "config", "user.name", "Test");
  git(work, "config", "user.email", "test@example.com");
  git(work, "checkout", "-q", "-b", "main");
  write(join(work, "a.txt"), "a\n");
  git(work, "add", "-A");
  git(work, "commit", "-q", "-m", "start");
  git(work, "push", "-q", "-u", "origin", "main");
  atrapa(stub);
  writeFileSync(join(stub, "pr.json"), JSON.stringify({ head: { sha: SHA } }));
  const env = {
    // The locale of the CI runner (C.UTF-8): gawk there rejects byte ranges in UTF-8, mawk does not.
    LC_ALL: "C.UTF-8",
    PATH: `${join(stub, "bin")}:${process.env.PATH ?? ""}`,
    GH_STUB: stub,
    ORKIESTRACJA_REPO: "wlasciciel/repo",
    ORKIESTRACJA_ODSTEP: "0",
    ORKIESTRACJA_SCRATCHPAD: "",
  };
  return { root, origin, work, stub, env };
}

const runsOf = (...r: [string, string, string | null, number?][]): object => ({
  check_runs: r.map(([name, status, conclusion, id], i) => ({ name, status, conclusion, id: id ?? 900 + i })),
});
const checks = (fx: Fx, body: object, file = "checks.json"): void => writeFileSync(join(fx.stub, file), JSON.stringify(body));
const ci = (fx: Fx, args: string[], env: Record<string, string> = {}): Run => run("bash", [CI, ...args], fx.work, { ...fx.env, ...env });
const checkCalls = (fx: Fx): string[] => calls(fx).filter((c) => c.ep.includes("check-runs")).map((c) => c.ep.replace(/^.*check-runs/, ""));

describe("ci-wait.sh", () => {
  it("reports a green PR in one line, neutral and skipped counting as green, and writes --out", () => {
    const fx = fixture();
    checks(fx, runsOf(["unit", "completed", "success"], ["e2e", "completed", "skipped"], ["info", "completed", "neutral"]));
    const out = join(fx.root, "ci.txt");
    const r = ci(fx, ["42", "--bg", "--out", out]);
    expect(r.status, r.stderr).toBe(0);
    expect(r.stdout).toBe(`ci: PR #42 sha ${SHA} zielone 3/3\n`);
    expect(readFileSync(out, "utf8")).toBe(r.stdout);
    expect(calls(fx).map((c) => c.ep)).toEqual(["repos/wlasciciel/repo/pulls/42", `repos/wlasciciel/repo/commits/${SHA}/check-runs?per_page=100&page=1`]);
    expect(calls(fx)[1].a).not.toContain("--paginate");
  });

  it("reads every page of 100 check-runs", () => {
    const fx = fixture();
    checks(fx, runsOf(...Array.from({ length: 100 }, (_, i): [string, string, string] => [`j${i}`, "completed", "success"])));
    checks(fx, runsOf(["ostatni", "completed", "failure"]), "checks.page2.json");
    const r = ci(fx, [SHA]);
    expect(r.status).toBe(3);
    expect(r.stdout.split("\n")[0]).toBe(`ci: CZERWONE 1/101: ostatni (failure); sha ${SHA}`);
    expect(checkCalls(fx)).toEqual(["?per_page=100&page=1", "?per_page=100&page=2"]);
  });

  it("names the red checks and quotes the first errors from the failed jobs' logs", () => {
    const fx = fixture();
    checks(fx, runsOf(["lint", "completed", "success", 10], ["unit-sim", "completed", "failure", 11], ["e2e-3", "completed", "cancelled", 12]));
    write(
      join(fx.stub, "logs-11.txt"),
      [
        "2026-12-12T10:00:00.1234567Z Run pnpm test",
        "2026-12-12T10:00:01.1234567Z \x1b[31m FAIL \x1b[39m packages/sim/test/a.test.ts > coś",
        "2026-12-12T10:00:02.1234567Z AssertionError: expected 1 to be 2",
        "2026-12-12T10:00:03.1234567Z      Tests  1 failed | 20 passed",
        "2026-12-12T10:00:04.1234567Z ##[error]Process completed with exit code 1.",
      ].join("\n"),
    );
    const r = ci(fx, ["42"]);
    expect(r.status).toBe(3);
    expect(r.stdout.split("\n")).toEqual([
      `ci: CZERWONE 2/3: unit-sim (failure), e2e-3 (cancelled); PR #42 sha ${SHA}`,
      "  unit-sim:  FAIL  packages/sim/test/a.test.ts > coś",
      "  unit-sim: AssertionError: expected 1 to be 2",
      "  unit-sim:      Tests  1 failed | 20 passed",
      "  e2e-3: (log niedostępny)",
      "",
    ]);
    expect(calls(fx).filter((c) => c.ep.endsWith("/logs")).map((c) => c.ep)).toEqual([
      "repos/wlasciciel/repo/actions/jobs/11/logs",
      "repos/wlasciciel/repo/actions/jobs/12/logs",
    ]);
  });

  it("shortens the lines over the time limit of the job „Unit test time” to file, test and time", () => {
    const fx = fixture();
    checks(fx, runsOf(["Unit test time", "completed", "failure", 13]));
    // A sample of the job's log of 19.12 (job 155950147628).
    write(join(fx.stub, "logs-13.txt"), readFileSync(join(HERE, "dane", "unit-test-time.txt"), "utf8"));
    const r = ci(fx, ["42"]);
    expect(r.status).toBe(3);
    expect(r.stdout.split("\n").slice(1)).toEqual([
      "  Unit test time: packages/sim/test/traffic-bodies-bend.test.ts > by Mełgiewska and Aleja Andersa, seed 1: no two hold each other up (G-1578): 20.4 s (100% z 20.0 s)",
      "  Unit test time: packages/sim/test/traffic-bodies-bend.test.ts > by Mełgiewska and Aleja Andersa, seed 5: no two hold each other up (G-1578): 19.2 s (96% z 20.0 s)",
      "",
    ]);
  });

  it("quotes at most 30 lines, 10 from one job, and the last line of a log without an error", () => {
    const fx = fixture();
    const ids = [21, 22, 23, 24];
    checks(fx, runsOf(["cichy", "completed", "failure", 20], ...ids.map((id): [string, string, string, number] => [`job${id}`, "completed", "failure", id])));
    write(join(fx.stub, "logs-20.txt"), "wszystko dobrze\nkoniec kroku\n\n");
    for (const id of ids) write(join(fx.stub, `logs-${id}.txt`), Array.from({ length: 12 }, (_, i) => `Error: ${id}-${i}`).join("\n"));
    const r = ci(fx, ["42"]);
    expect(r.status).toBe(3);
    const lines = r.stdout.trim().split("\n");
    expect(lines).toHaveLength(31);
    expect(lines[1]).toBe("  cichy: (bez linii błędu; ostatnia: koniec kroku)");
    expect(lines.filter((l) => l.startsWith("  job21:"))).toHaveLength(10);
    expect(lines[30]).toBe("  job23: Error: 23-8");
  });

  it("waits while a check runs and reports green once all completed", () => {
    const fx = fixture();
    checks(fx, runsOf(["unit", "completed", "success"], ["e2e", "in_progress", null]), "checks.poll1.json");
    checks(fx, runsOf(["unit", "completed", "success"], ["e2e", "queued", null]), "checks.poll2.json");
    checks(fx, runsOf(["unit", "completed", "success"], ["e2e", "completed", "success"]));
    const r = ci(fx, ["42"]);
    expect(r.status, r.stderr).toBe(0);
    expect(r.stdout).toBe(`ci: PR #42 sha ${SHA} zielone 2/2\n`);
    expect(checkCalls(fx)).toHaveLength(3);
  });

  it("gives up at the limit with code 4 and names the running checks", () => {
    const fx = fixture();
    checks(fx, runsOf(["unit", "completed", "success"], ["e2e (2)", "in_progress", null]));
    const r = ci(fx, ["42", "--limit", "0"]);
    expect(r.status).toBe(4);
    expect(r.stdout).toBe(`ci: LIMIT 0 s, w toku 1/2: e2e (2); PR #42 sha ${SHA}\n`);
  });

  it("stops with code 4 when no check-run shows up, and waits for late ones", () => {
    const fx = fixture();
    checks(fx, { check_runs: [] });
    const none = ci(fx, ["42"], { ORKIESTRACJA_BEZ_RUNOW: "0" });
    expect(none.status).toBe(4);
    expect(none.stdout).toBe(`ci: brak check-runów po 0 s; PR #42 sha ${SHA} (CI nie ruszyło?)\n`);
    const slow = fixture();
    checks(slow, { check_runs: [] });
    writeFileSync(join(slow.stub, "checks.delay"), "1.1");
    const late1 = ci(slow, ["42"], { ORKIESTRACJA_BEZ_RUNOW: "0" });
    expect(late1.stdout, "G-1299: komunikat podaje próg, nie zegar").toBe(`ci: brak check-runów po 0 s; PR #42 sha ${SHA} (CI nie ruszyło?)\n`);
    const late = fixture();
    checks(late, { check_runs: [] }, "checks.poll1.json");
    checks(late, runsOf(["unit", "completed", "success"]));
    const r = ci(late, ["42"]);
    expect(r.status, r.stderr).toBe(0);
    expect(checkCalls(late)).toHaveLength(2);
  });

  it("fails with code 6 after three failed reads in a row", () => {
    const fx = fixture();
    writeFileSync(join(fx.stub, "checks.fail"), "");
    const r = ci(fx, ["42"]);
    expect(r.status).toBe(6);
    expect(checkCalls(fx)).toHaveLength(3);
  });

  it.each([[[]], [["abc"]], [["42", "43"]], [["42", "--limit", "x"]], [["42", "--out"]], [["42", "--out", "/brak/katalogu/ci.txt"]], [["42", "--szybko"]]])("refuses %j with code 2", (args) => {
    const fx = fixture();
    const r = ci(fx, args);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain("--help");
    expect(calls(fx)).toEqual([]);
  });

  it("answers --help with the syntax, input, output and codes", () => {
    const fx = fixture();
    const r = ci(fx, ["--help"]);
    expect(r.status).toBe(0);
    for (const k of ["Składnia:", "Wejście:", "Wyjście:", "Kody:"]) expect(r.stdout).toContain(k);
  });
});

const B = "b".repeat(40);

/** Two open PRs, a locked agent worktree one commit ahead while main moved on, and reports in a scratchpad. */
function world(): Fx & { wt: string; scratch: string } {
  const fx = fixture();
  const wt = join(fx.root, "wt-a");
  git(fx.work, "worktree", "add", "-q", "-b", "feat/a", wt, "origin/main");
  write(join(wt, "b.txt"), "b\n");
  git(wt, "add", "-A");
  git(wt, "commit", "-q", "-m", "feat: b");
  git(fx.work, "worktree", "lock", "--reason", "agent", wt);
  const other = join(fx.root, "other");
  git(fx.root, "clone", "-q", fx.origin, other);
  write(join(other, "c.txt"), "c\n");
  git(other, "add", "-A");
  git(other, "-c", "user.name=T", "-c", "user.email=t@e", "commit", "-q", "-m", "main: c");
  git(other, "push", "-q", "origin", "main");
  writeFileSync(join(fx.stub, "open.json"), JSON.stringify([{ number: 7, head: { ref: "feat/a", sha: SHA } }, { number: 8, head: { ref: "feat/b", sha: B } }]));
  writeFileSync(join(fx.stub, "pr-7.json"), JSON.stringify({ mergeable: true, mergeable_state: "clean" }));
  writeFileSync(join(fx.stub, "pr-8.json"), JSON.stringify({ mergeable: null, mergeable_state: "unknown" }));
  checks(fx, runsOf(["unit", "completed", "success"], ["e2e", "completed", "skipped"]), `checks-${SHA}.json`);
  checks(fx, runsOf(["unit", "completed", "failure"], ["e2e", "in_progress", null], ["lint", "completed", "success"]), `checks-${B}.json`);
  const scratch = join(fx.root, "scratch");
  for (let i = 1; i <= 6; i++) {
    write(join(scratch, `z${i}-raport.md`), "r\n");
    utimesSync(join(scratch, `z${i}-raport.md`), 1_800_000_000 + i * 60, 1_800_000_000 + i * 60);
  }
  write(join(scratch, "inny.md"), "x\n");
  return { ...fx, wt, scratch };
}

const runStatus = (fx: Fx, args: string[]): Run => run("bash", [STATUS, ...args], fx.work, fx.env);

describe("status.sh", () => {
  it("lists open PRs with CI and mergeable, worktrees against origin/main and the 5 newest reports", () => {
    const fx = world();
    const r = runStatus(fx, ["--scratchpad", fx.scratch]);
    expect(r.status, r.stderr).toBe(0);
    const lines = r.stdout.split("\n");
    expect(lines).toContain(`| #7 | feat/a | aaaaaaaa | zielone 2/2 | tak (clean) |`);
    expect(lines).toContain(`| #8 | feat/b | bbbbbbbb | CZERWONE 1/3, w toku 1 | ? (unknown) |`);
    expect(lines).toContain(`| ${fx.work} | main | +0/-1 | nie |`);
    expect(lines).toContain(`| ${fx.wt} | feat/a | +1/-1 | agent |`);
    expect(lines).toContain("### PR-y otwarte (2)");
    expect(lines).toContain("### Worktree (2)");
    const reports = lines.filter((l) => /^- .* z\d-raport\.md$/.test(l)).map((l) => l.slice(-12));
    expect(reports).toEqual(["z6-raport.md", "z5-raport.md", "z4-raport.md", "z3-raport.md", "z2-raport.md"]);
  });

  it("shows the last run of map-refresh and its branches without a pull request (G-1904)", () => {
    const fx = world();
    const at = (n: number): string => `https://github.com/wlasciciel/repo/actions/runs/${n}`;
    const wf = (...r: [number, string, string | null, string][]): void =>
      writeFileSync(join(fx.stub, "runs.json"), JSON.stringify({ workflow_runs: r.map(([n, status, conclusion, created_at]) => ({ status, conclusion, created_at, html_url: at(n) })) }));
    const lines = (): string[] => {
      const r = runStatus(fx, []);
      expect(r.status, r.stderr).toBe(0);
      const all = r.stdout.split("\n");
      return all.slice(all.indexOf("### Odświeżenie mapy (map-refresh)") + 1).slice(0, 2);
    };
    // No run and no branch yet.
    wf();
    expect(lines()).toEqual(["- Przebieg: brak przebiegów", "- Gałęzie bez PR-a (0): brak"]);

    wf([3, "completed", "failure", "2026-12-21T10:49:02Z"], [2, "completed", "success", "2026-12-14T19:33:57Z"]);
    writeFileSync(join(fx.stub, "refs.json"), JSON.stringify(["map-refresh/2026-12-07", "map-refresh/2026-12-14", "map-refresh-inna", "map-refresh/2026-12-21"].map((b) => ({ ref: `refs/heads/${b}` }))));
    // A closed pull request is one too: the branch was looked at.
    writeFileSync(join(fx.stub, "list-map-refresh_2026-12-14.json"), JSON.stringify([{ number: 9, state: "closed" }]));
    expect(lines()).toEqual([`- Przebieg: ostatni CZERWONY (failure) 2026-12-21, ${at(3)}`, "- Gałęzie bez PR-a (2): map-refresh/2026-12-07, map-refresh/2026-12-21"]);
    expect(calls(fx).filter((c) => c.ep.includes("pulls?head=")).at(-1)?.ep).toBe("repos/wlasciciel/repo/pulls?head=wlasciciel:map-refresh/2026-12-21&state=all&per_page=1");
    expect(calls(fx).every((c) => c.m === "GET")).toBe(true);

    wf([4, "in_progress", null, "2026-12-28T03:17:00Z"], [3, "completed", "success", "2026-12-21T10:49:02Z"]);
    expect(lines()[0]).toBe(`- Przebieg: w toku od 2026-12-28 (${at(4)}); ostatni zielony 2026-12-21, ${at(3)}`);
    wf([4, "queued", null, "2026-12-28T03:17:00Z"]);
    expect(lines()[0]).toBe(`- Przebieg: w toku od 2026-12-28 (${at(4)}); bez zakończonego przebiegu`);

    // GitHub not answering these is said in place; the rest of the block stands.
    for (const k of ["runs", "refs"]) writeFileSync(join(fx.stub, `${k}.fail`), "");
    expect(lines()).toEqual(["- Przebieg: błąd API", "- Gałęzie bez PR-a (?): błąd API"]);
  });

  it("replaces only the auto block, leaving every other byte of the file", () => {
    const fx = world();
    const file = join(fx.root, "stan.md");
    const head = "# Stan\n\nRęczne notatki <!-- auto --> w linii.\n";
    const tail = "<!-- /auto -->\n\n## Dalej\nbez końca linii";
    writeFileSync(file, `${head}<!-- auto -->\nstary\nblok\n${tail}`);
    const r = runStatus(fx, ["--zapisz", file]);
    expect(r.status, r.stderr).toBe(0);
    expect(readFileSync(file, "utf8")).toBe(`${head}<!-- auto -->\n${r.stdout}${tail}`);
    expect(r.stdout).toContain("scratchpad nie podany");
  });

  it("appends the block to a file without one, then replaces it on the next run", () => {
    const fx = world();
    const file = join(fx.root, "stan.md");
    writeFileSync(file, "notatki\nbez końca linii");
    const r = runStatus(fx, ["--zapisz", file]);
    expect(r.status, r.stderr).toBe(0);
    expect(readFileSync(file, "utf8")).toBe(`notatki\nbez końca linii\n<!-- auto -->\n${r.stdout}<!-- /auto -->\n`);
    writeFileSync(join(fx.stub, "open.json"), "[]");
    const again = runStatus(fx, ["--zapisz", file]);
    expect(again.stdout).toContain("### PR-y otwarte (0)");
    expect(readFileSync(file, "utf8")).toBe(`notatki\nbez końca linii\n<!-- auto -->\n${again.stdout}<!-- /auto -->\n`);
    const fresh = join(fx.root, "nowy.md");
    expect(runStatus(fx, ["--zapisz", fresh]).status).toBe(0);
    expect(readFileSync(fresh, "utf8")).toMatch(/^<!-- auto -->\nStan z .*<!-- \/auto -->\n$/s);
  });

  it("refuses a block without its closing line and leaves the file as it was", () => {
    const fx = world();
    const file = join(fx.root, "stan.md");
    const text = "<!-- /auto -->\n<!-- auto -->\nnotatki ręczne\n";
    writeFileSync(file, text);
    const r = runStatus(fx, ["--zapisz", file]);
    expect(r.status).toBe(2);
    expect(readFileSync(file, "utf8")).toBe(text);
  });

  it("answers --help with code 0 and refuses an unknown argument with code 2", () => {
    const fx = fixture();
    const h = runStatus(fx, ["--help"]);
    expect(h.status).toBe(0);
    for (const k of ["Składnia:", "Wejście:", "Wyjście:", "Kody:"]) expect(h.stdout).toContain(k);
    expect(runStatus(fx, ["--cos"]).status).toBe(2);
    expect(runStatus(fx, ["--scratchpad", join(fx.root, "brak")]).status).toBe(2);
  });
});
