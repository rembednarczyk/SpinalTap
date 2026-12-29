import { execFileSync } from "node:child_process";
import { appendFileSync, mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { REFERENCE_RUNS } from "./gate.ts";

/**
 * The runs of main whose unit times are the reference: of the time gate (ADR-0083, job Unit test
 * time in `ci.yml`) and of the shards' split (ADR-0109, `refresh.ts`).
 * `node tools/test-time/src/reference.ts <dir> [--runs 5] [--skip <run id>] [--repo owner/name]`
 * downloads them into `<dir>/1`, `<dir>/2`, ..., newest first, and writes `reference=` to
 * `GITHUB_OUTPUT`.
 *
 * A run is a reference when it holds `unit-times-*`, whatever the rest of it did: only a passing
 * shard uploads its times (`ci.yml`), so a red test gives no time, and a run red by the time gate
 * itself, by coverage or by e2e still timed main's code on a runner. Until 6.12 only green runs
 * counted, among the last 30: a docs-only merge is green with no times, a code merge to a red main
 * is red with them, so 37 docs merges after the last green run of code (65924e61, 5.12) took the
 * window, the reference shrank 5 -> 2 -> 1 -> 0 runs and with fewer than 3 the shards' pace went
 * too (`MIN_GROWTH_RUNS`): unscaled, 8 tests of 8e40ed0d failed at 75%, 7 of them under it at
 * main's pace. A red gate kept main red and main's red kept the gate without its reference.
 */

/** A run of `ci.yml` on main, as the API lists it, newest first. */
export interface MainRun {
  readonly id: number;
  readonly sha: string;
  readonly event: string;
  readonly status: string;
  readonly conclusion: string | null;
}

/** How many runs of main are looked through, newest first: one page of the API, about a day and a half of merges with docs (6.12). */
export const REFERENCE_WINDOW = 100;

/** The runs of main's own code in full: a merge (push) and the nightly run. */
export const REFERENCE_EVENTS: readonly string[] = ["push", "schedule"];

/** The runs that may hold main's times: finished, of main's own code, not the run asking; any conclusion. */
export const candidates = (runs: readonly MainRun[], self?: number): MainRun[] =>
  runs.filter((r) => r.status === "completed" && REFERENCE_EVENTS.includes(r.event) && r.id !== self);

/**
 * The first `count` runs `fetch` finds times in, newest first. `fetch` gets the run and its number
 * among those found so far plus one (its directory), and says whether it had times: a docs-only run
 * has none, nor one that ran nothing again (its pull request's full run on the same base).
 */
export const pickRuns = (runs: readonly MainRun[], fetch: (run: MainRun, n: number) => boolean, count: number): MainRun[] => {
  const out: MainRun[] = [];
  for (const run of runs) {
    if (out.length === count) break;
    if (fetch(run, out.length + 1)) out.push(run);
  }
  return out;
};

const gh = (args: readonly string[]): string => execFileSync("gh", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });

/** The newest `REFERENCE_WINDOW` finished runs of `ci.yml` on main. */
export const listMainRuns = (repo: string): MainRun[] =>
  JSON.parse(
    gh(["api", `repos/${repo}/actions/workflows/ci.yml/runs?branch=main&status=completed&per_page=${REFERENCE_WINDOW}`, "--jq", "[.workflow_runs[] | {id, sha: .head_sha, event, status, conclusion}]"]),
  ) as MainRun[];

/** The run's `unit-times-*` into `dir`; false (and no `dir`) when it has none. */
export const downloadTimes = (repo: string, id: number, dir: string): boolean => {
  try {
    gh(["run", "download", String(id), "--repo", repo, "--pattern", "unit-times-*", "--dir", dir]);
    return true;
  } catch {
    rmSync(dir, { recursive: true, force: true });
    return false;
  }
};

/** Downloads the reference runs, each into `dirOf(run, n)`; the runs found, newest first. */
export const downloadReference = (repo: string, count: number, dirOf: (run: MainRun, n: number) => string, self?: number): MainRun[] =>
  pickRuns(candidates(listMainRuns(repo), self), (run, n) => downloadTimes(repo, run.id, dirOf(run, n)), count);

const arg = (name: string): string | undefined => {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
};

const main = (): void => {
  const dir = process.argv[2];
  if (!dir || dir.startsWith("--")) {
    console.error("usage: node tools/test-time/src/reference.ts <dir> [--runs 5] [--skip <run id>] [--repo owner/name]");
    process.exitCode = 2;
    return;
  }
  const repo = arg("--repo") ?? process.env.GITHUB_REPOSITORY ?? "rembednarczyk/SpinalTap";
  const skip = arg("--skip");
  mkdirSync(dir, { recursive: true });
  const found = downloadReference(repo, Number(arg("--runs") ?? REFERENCE_RUNS), (_, n) => join(dir, String(n)), skip ? Number(skip) : undefined);
  for (const r of found) console.log(`run ${r.id} (main ${r.sha.slice(0, 7)}, ${r.event}, ${r.conclusion}): unit times downloaded`);
  console.log(`${found.length} run(s) of main with unit test times among the last ${REFERENCE_WINDOW} finished.`);
  const first = found[0];
  if (first && process.env.GITHUB_OUTPUT) {
    const server = process.env.GITHUB_SERVER_URL ?? "https://github.com";
    appendFileSync(process.env.GITHUB_OUTPUT, `reference=main ${first.sha.slice(0, 7)}, run ${server}/${repo}/actions/runs/${first.id}\n`);
  }
};

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) main();
