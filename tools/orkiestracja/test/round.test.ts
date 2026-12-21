import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { atrapa, calls, git, HERE, run, write, type Run } from "./pomoc.ts";
import { cleanup, fixture as repoFixture, mainCommit, tempDir } from "./repo.ts";

/**
 * `round.sh` (change of 19.12) with `gh` replaced by the stub: main red on its last completed run while a newer
 * one runs, a red PR whose failed jobs give their test titles from the logs (vitest and playwright, timestamps
 * and ANSI stripped), green PRs oldest first, a PR still running; the output cut to 20 lines with the whole
 * of it in --out; a failed API read stops with the steps left. Only GETs: the script never reruns anything.
 */

const ROUND = join(HERE, "..", "round.sh");
const [A, B, C, D] = ["a", "b", "c", "d"].map((x) => x.repeat(40));

afterEach(cleanup);

interface Fx {
  root: string;
  work: string;
  stub: string;
  env: Record<string, string>;
}

/** A bare repository without origin (`pnpm status` only warns that it cannot fetch) and the `gh` stub. */
function fixture(): Fx {
  const root = tempDir("orkiestracja-round-");
  const work = join(root, "work");
  const stub = join(root, "stub");
  git(root, "init", "-q", work);
  atrapa(stub);
  // LC_ALL as on the CI runner: gawk in UTF-8 rejected the byte range of `przekroczenia` (common.sh) that mawk took.
  const env = { LC_ALL: "C.UTF-8", PATH: `${join(stub, "bin")}:${process.env.PATH ?? ""}`, GH_STUB: stub, ORKIESTRACJA_REPO: "wlasciciel/repo", ORKIESTRACJA_SCRATCHPAD: "", ORKIESTRACJA_WSTRZYMANE: join(root, "wstrzymane-pr.txt") };
  return { root, work, stub, env };
}

const json = (fx: Fx, name: string, body: unknown): void => writeFileSync(join(fx.stub, name), JSON.stringify(body));
const pull = (number: number, sha: string, title: string, day: number) => ({ number, title, head: { sha, ref: `feat/${number}` }, created_at: `2026-12-${day}T10:00:00Z` });
const runsOf = (...r: Array<[string, string, string | null, number]>) => ({ check_runs: r.map(([name, status, conclusion, id]) => ({ name, status, conclusion, id })) });
const round = (fx: Fx, args: string[] = []): Run => run("bash", [ROUND, ...args], fx.work, fx.env);

/** Main red (run 88, second attempt) under a running run 90; PR #5 red, #7 and #8 green, #9 running. */
function github(fx: Fx): void {
  json(fx, "open.json", [pull(8, D, "Zielony nowszy", 12), pull(5, B, "Czerwony", 11), pull(7, A, "Zielony starszy", 10), pull(9, C, "W toku", 13)]);
  for (const [n, state] of [[5, "unstable"], [7, "clean"], [8, "behind"], [9, "unstable"]] as const) json(fx, `pr-${n}.json`, { mergeable: true, mergeable_state: state });
  json(fx, `checks-${A}.json`, runsOf(["unit", "completed", "success", 1]));
  json(fx, `checks-${D}.json`, runsOf(["unit", "completed", "success", 2], ["e2e", "completed", "skipped", 3]));
  json(fx, `checks-${C}.json`, runsOf(["unit", "in_progress", null, 4]));
  json(fx, `checks-${B}.json`, runsOf(["lint", "completed", "success", 300], ["Unit tests (1)", "completed", "failure", 301], ["E2E", "completed", "failure", 302], ["ext", "completed", "failure", 303]));
  json(fx, "job-301.json", { run_id: 77, run_attempt: 1, status: "completed" });
  json(fx, "job-302.json", { run_id: 77, run_attempt: 1, status: "completed" });
  json(fx, "run-77.json", { status: "completed", run_attempt: 1 });
  const ts = (l: string): string => `2026-12-19T10:00:00.1234567Z ${l}`;
  write(
    join(fx.stub, "logs-301.txt"),
    [
      "Run pnpm test",
      "     \x1b[31m×\x1b[39m finds no new place of kerb-gap-bare 20575ms",
      " \x1b[31mFAIL\x1b[39m   shared  tools/glitch-scan/test/a.test.ts > the scan > finds no new place of kerb-gap-bare",
      "     × second one 12ms",
      " FAIL   shared  tools/b.test.ts > third",
      " FAIL   shared  tools/c.test.ts > fourth",
      "AssertionError: expected 1 to be 2",
    ].map(ts).join("\n"),
  );
  write(
    join(fx.stub, "logs-302.txt"),
    [
      "  ✘  14 [chromium] › e2e/npr-perf.spec.ts:271:3 › night › matches the snapshot (1.5m)",
      "  ✘  15 [chromium] › e2e/npr-perf.spec.ts:271:3 › night › matches the snapshot (retry #1) (1.5m)",
    ].map(ts).join("\n"),
  );
  json(fx, "runs.json", {
    workflow_runs: [
      { id: 90, status: "in_progress", conclusion: null, head_sha: "9".repeat(40), run_attempt: 1, display_title: "feat: nowe\n\nopis" },
      { id: 88, status: "completed", conclusion: "failure", head_sha: "8".repeat(40), run_attempt: 2, display_title: "fix: stare" },
    ],
  });
  json(fx, "runjobs-88.json", { jobs: [{ name: "Build", status: "completed", conclusion: "success", id: 402 }, { name: "Unit tests (2)", status: "completed", conclusion: "failure", id: 401 }] });
  json(fx, "job-401.json", { run_id: 88, run_attempt: 2, status: "completed" });
  json(fx, "run-88.json", { status: "completed", run_attempt: 2 });
}

describe("round.sh", () => {
  it("shows main's CI, the red PR's and main's failed jobs with test titles, and the mergeable PRs oldest first", () => {
    const fx = fixture();
    github(fx);
    const out = join(fx.root, "runda.md");
    const r = round(fx, ["--out", out]);
    expect(r.status, r.stderr).toBe(0);
    expect(r.stdout.trimEnd().split("\n")).toEqual([
      `round: main ci.yml „feat: nowe”: in_progress brak sha 99999999; ostatni zakończony: failure sha 88888888`,
      "round: PR-y otwarte 4/5: zielone 2, CZERWONE 1, w toku/inne 1",
      "round: CZERWONY main sha 88888888 run 88 próba 2 (failure):",
      "  Unit tests (2) (failure) job 401 run 88 próba 2 ponów: nie (próba 2)",
      "    (log niedostępny)",
      `round: CZERWONY #5 „Czerwony” sha bbbbbbbb (CZERWONE 3/4):`,
      "  Unit tests (1) (failure) job 301 run 77 próba 1 ponów: tak",
      "    tools/glitch-scan/test/a.test.ts > the scan > finds no new place of kerb-gap-bare",
      "    second one",
      "    tools/b.test.ts > third",
      "  E2E (failure) job 302 run 77 próba 1 ponów: tak",
      "    e2e/npr-perf.spec.ts:271:3 › night › matches the snapshot",
      "  ext (failure): check-run 303 bez joba Actions",
      "round: w toku: #9 (w toku 1/1)",
      "round: do scalenia od najstarszego: #7, #8 (behind)",
      "round: porzucone: brak, rejestr nie sprawdzony (--registry)",
    ]);
    const full = readFileSync(out, "utf8");
    expect(full).toContain("### PR-y otwarte (4)");
    expect(full).toContain("| #5 | feat/5 | bbbbbbbb | CZERWONE 3/4 | tak (unstable) |");
    const c = calls(fx);
    expect(c.every((x) => x.m === "GET")).toBe(true);
    expect(c.filter((x) => x.ep.includes("/runs/77") && !x.ep.includes("jobs"))).toHaveLength(1);
    expect(c.find((x) => x.ep.includes("workflows/ci.yml/runs"))?.ep).toBe("repos/wlasciciel/repo/actions/workflows/ci.yml/runs?branch=main&per_page=100");
  });

  it("keeps stdout to 20 lines with the whole result in --out, and stops on a failed read with the steps left", () => {
    const fx = fixture();
    github(fx);
    json(fx, `checks-${B}.json`, runsOf(...Array.from({ length: 25 }, (_, i): [string, string, string, number] => [`j${i}`, "completed", "failure", 500 + i])));
    const out = join(fx.root, "runda.md");
    const r = run("bash", [ROUND, "--out", out], fx.work, { ...fx.env, ORKIESTRACJA_LIMIT_PR: "3" });
    expect(r.status, r.stderr).toBe(0);
    const lines = r.stdout.trimEnd().split("\n");
    expect(lines).toHaveLength(20);
    expect(lines[1]).toBe("round: PR-y otwarte 4/3: zielone 2, CZERWONE 1, w toku/inne 1; limit, nowy PR dopiero przy < 3");
    expect(lines[16]).toMatch(new RegExp(`^ {2}… i jeszcze \\d+ linii \\(pełny wynik: ${out}\\)$`));
    expect(lines[18]).toBe("round: do scalenia od najstarszego: #7, #8 (behind)");
    expect(readFileSync(out, "utf8")).toContain("  j24 (failure): check-run 524 bez joba Actions");
    writeFileSync(join(fx.stub, "runs.fail"), "");
    const bad = round(fx);
    expect(bad.status).toBe(6);
    expect(bad.stdout).toBe("");
    expect(bad.stderr).toContain("round: zostało: CI na main czerwone PR-y i main PR-y do scalenia porzucone");
  });

  it("keeps a held PR out of the merge list with its reason, and names holds of PRs no longer open (19.12)", () => {
    const fx = fixture();
    github(fx);
    writeFileSync(fx.env.ORKIESTRACJA_WSTRZYMANE, "7|NIE PRZYJĘTE: niedopałki wiszą|19.12 21:00 UTC\n# uwaga\n1800|stary|18.12 10:00 UTC");
    const r = round(fx);
    expect(r.status, r.stderr).toBe(0);
    expect(r.stdout.trimEnd().split("\n").slice(-5)).toEqual([
      "round: w toku: #9 (w toku 1/1)",
      "round: #7 wstrzymany: NIE PRZYJĘTE: niedopałki wiszą (od 19.12 21:00 UTC)",
      "round: wstrzymane, a nie otwarte: #1800 (pnpm state --release <PR>)",
      "round: do scalenia od najstarszego: #8 (behind)",
      "round: porzucone: brak, rejestr nie sprawdzony (--registry)",
    ]);
  });

  it("gives file, test and time over the limit from the failed lines of the job „Unit test time”, at most 3", () => {
    const fx = fixture();
    github(fx);
    json(fx, `checks-${B}.json`, runsOf(["Unit test time", "completed", "failure", 304]));
    json(fx, "job-304.json", { run_id: 77, run_attempt: 1, status: "completed" });
    // A sample of the job's log of 19.12 (job 155950147628), and two more lines over the limit after it.
    const sample = readFileSync(join(HERE, "dane", "unit-test-time.txt"), "utf8").trimEnd().split("\n");
    const over = (t: string): string => `2026-12-19T21:24:11.0000000Z ##[error]tools/x.test.ts > opis > ${t}: 25.0 s, over 125% of its 20.0 s limit. Find what made it slower.`;
    write(join(fx.stub, "logs-304.txt"), [...sample.slice(0, -1), over("trzeci"), over("czwarty"), ...sample.slice(-1)].join("\n"));
    const r = round(fx);
    expect(r.status, r.stderr).toBe(0);
    const lines = r.stdout.split("\n");
    const at = lines.indexOf("  Unit test time (failure) job 304 run 77 próba 1 ponów: tak");
    expect(at, r.stdout).toBeGreaterThan(0);
    expect(lines.slice(at + 1, at + 5)).toEqual([
      "    packages/sim/test/traffic-bodies-bend.test.ts > by Mełgiewska and Aleja Andersa, seed 1: no two hold each other up (G-1578): 20.4 s (100% z 20.0 s)",
      "    packages/sim/test/traffic-bodies-bend.test.ts > by Mełgiewska and Aleja Andersa, seed 5: no two hold each other up (G-1578): 19.2 s (96% z 20.0 s)",
      "    tools/x.test.ts > trzeci: 25.0 s (125% z 20.0 s)",
      "round: w toku: #9 (w toku 1/1)",
    ]);
  });

  it("lists entries „w PR #N” whose PR is no longer open, by PR, at most 5 lines with the rest in --out (20.12, #1903)", () => {
    const fx = fixture();
    github(fx);
    const reg = join(fx.root, "rej");
    const entries = [
      ["G-1501", "w PR #1903 (20.12)"],
      ["G-1600", "w PR (#1900, 20.12, PRZYJĘTE)"],
      ["G-1700", "w PR #7"], // open: quiet
      ["G-1701", "częściowo (#1904 scalony); wcześniej: w PR #1904"], // „częściowo”: quiet
      ["G-1702", "w naprawie; wcześniej: w PR (#1905)"], // only in the history: quiet
      ["G-1601", "w PR #1901"],
      ["G-1602", "w PR #1902"],
      ["G-1503", "w PR #1903"],
    ];
    const registry = (more: string[][]): void => write(join(reg, "docs/glitches.md"), [...entries, ...more].map(([g, st]) => `### ${g} x\n- Status: ${st}\n`).join("\n"));
    registry([]);
    const four = round(fx, ["--registry", reg]);
    expect(four.status, four.stderr).toBe(0);
    expect(four.stdout.trimEnd().split("\n").slice(-5)).toEqual([
      "round: zaległe „w PR” przy PR-ach nie otwartych (5 wpisów; archiwum albo „częściowo …”):",
      "  #1900: G-1600",
      "  #1901: G-1601",
      "  #1902: G-1602",
      "  #1903: G-1501, G-1503",
    ]);
    registry([["G-1603", "w PR #1906"]]);
    const out = join(fx.root, "runda.md");
    const five = round(fx, ["--registry", reg, "--out", out]);
    expect(five.status, five.stderr).toBe(0);
    const lines = five.stdout.trimEnd().split("\n");
    expect(lines).toHaveLength(20);
    expect(lines.slice(-6)).toEqual([
      "round: porzucone: brak",
      "round: zaległe „w PR” przy PR-ach nie otwartych (6 wpisów; archiwum albo „częściowo …”):",
      "  #1900: G-1600",
      "  #1901: G-1601",
      "  #1902: G-1602",
      "  … i jeszcze 2 PR-ów (pełna lista w --out)",
    ]);
    expect(readFileSync(out, "utf8")).toContain("  #1903: G-1501, G-1503\n  #1906: G-1603\n");
  });

  it("answers --help before any work", () => {
    const h = run("bash", [ROUND, "--help"], HERE);
    expect(h.status).toBe(0);
    expect(h.stdout).toMatch(/Składnia: pnpm round /);
  });

  it("finds abandoned work: old branches outside main without a PR, and glitches being fixed without a PR (19.12)", () => {
    const fx = repoFixture();
    const now = Math.floor(Date.now() / 1000);
    /** A branch from origin/main with one commit `hours` old. */
    const branch = (name: string, file: string, hours: number): void => {
      git(fx.work, "checkout", "-q", "-b", name, "origin/main");
      write(join(fx.work, file), `${name}\n`);
      git(fx.work, "add", "-A");
      const date = `@${now - hours * 3600 - 60} +0000`;
      const r = run("git", ["commit", "-q", "-m", name], fx.work, { GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date });
      expect(r.status, r.stderr).toBe(0);
    };
    branch("feat/lancuch", "lancuch.txt", 48); // G-1501…G-1509: the chain left on a branch without a PR for a day
    branch("fix/g1609", "g1609.txt", 3); // G-1609 ready on a branch without a PR
    branch("fix/wczoraj", "wczoraj.txt", 20); // under the 24 h of round's fresh list, over half of it (both sides)
    branch("fix/scalona", "scalona.txt", 30); // squash-merged: its content is in main
    branch("fix/zamknieta", "zamknieta.txt", 30); // its PR merged (closed list)
    branch("feat/otwarta", "otwarta.txt", 30); // open PR
    branch("feat/stara", "stara.txt", 24 * 20); // older than 14 days: counted only
    git(fx.work, "checkout", "-q", "--detach", "origin/main");
    mainCommit(fx, "scalona.txt", "fix/scalona\n");
    git(fx.work, "fetch", "-q", "origin");
    writeFileSync(join(fx.stub, "open.json"), JSON.stringify([{ number: 1900, title: "fix: G-1611", body: "", head: { ref: "feat/otwarta", sha: "a" } }]));
    writeFileSync(join(fx.stub, "closed.json"), JSON.stringify([{ head: { ref: "fix/zamknieta" }, merged_at: "2026-12-18T10:00:00Z" }]));
    const reg = join(fx.root, "rej");
    write(
      join(reg, "docs/glitches.md"),
      [
        "### G-1501 Łańcuch\n- Status: w naprawie (łańcuch G-1501…G-1509 na gałęzi feat/lancuch)\n",
        "### G-1609 Gotowe\n- Status: zgłoszone; gotowe na gałęzi fix/g1609\n",
        "### G-1610 W PR\n- Status: w naprawie, w PR #1890\n",
        "### G-1611 W tytule PR\n- Status: w naprawie\n",
        "### G-1612 Otwarte\n- Status: zgłoszone\n",
      ].join("\n"),
    );
    const r = run("bash", [join(HERE, "..", "abandoned.sh"), "--registry", reg], fx.work, fx.env);
    expect(r.status, r.stderr).toBe(0);
    expect(r.stdout.trimEnd().split("\n")).toEqual([
      "gałąź feat/lancuch: 1 commit(ów) poza main, ostatni 48 h temu, bez PR-a",
      "gałąź fix/wczoraj: 1 commit(ów) poza main, ostatni 20 h temu, bez PR-a",
      "gałąź fix/g1609: 1 commit(ów) poza main, ostatni 3 h temu, bez PR-a",
      "gałęzie: 1 z pracą poza main starszych niż 14 dni (pominięte; ORKIESTRACJA_PORZUCONE_DNI)",
      "G-1501: w naprawie (łańcuch G-1501…G-1509 na gałęzi feat/lancuch)",
      "G-1609: zgłoszone; gotowe na gałęzi fix/g1609",
    ]);
    // round: on stdout only the fresh branch (< 24 h) and the glitches, the rest counted; the whole list in --out (20.12).
    writeFileSync(join(fx.stub, "pr-1900.json"), JSON.stringify({ mergeable: true, mergeable_state: "clean" }));
    writeFileSync(join(fx.stub, "checks.json"), JSON.stringify(runsOf(["unit", "completed", "success", 1])));
    writeFileSync(join(fx.stub, "runs.json"), JSON.stringify({ workflow_runs: [] }));
    const out = join(fx.root, "runda.md");
    const env = { ...fx.env, LC_ALL: "C.UTF-8", ORKIESTRACJA_SCRATCHPAD: "", ORKIESTRACJA_WSTRZYMANE: join(fx.root, "wstrzymane-pr.txt") };
    const rr = run("bash", [ROUND, "--registry", reg, "--out", out], fx.work, env);
    expect(rr.status, rr.stderr).toBe(0);
    expect(rr.stdout.trimEnd().split("\n").slice(-6)).toEqual([
      "round: porzucone (6):",
      "  gałąź fix/wczoraj: 1 commit(ów) poza main, ostatni 20 h temu, bez PR-a",
      "  gałąź fix/g1609: 1 commit(ów) poza main, ostatni 3 h temu, bez PR-a",
      "  G-1501: w naprawie (łańcuch G-1501…G-1509 na gałęzi feat/lancuch)",
      "  G-1609: zgłoszone; gotowe na gałęzi fix/g1609",
      "  … i jeszcze 2 starszych lub zbiorczych (pełna lista w --out)",
    ]);
    const full = readFileSync(out, "utf8");
    expect(full).toContain("  gałąź feat/lancuch: 1 commit(ów) poza main, ostatni 48 h temu, bez PR-a");
    expect(full).toContain("  gałęzie: 1 z pracą poza main starszych niż 14 dni (pominięte; ORKIESTRACJA_PORZUCONE_DNI)");
  });
});
