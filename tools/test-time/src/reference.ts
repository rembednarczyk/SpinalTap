import { execFile } from "node:child_process";
import { appendFileSync, mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";
import { REFERENCE_RUNS } from "./gate.ts";
import { type Api, testedRun, timesOfMain } from "./tested.ts";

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
 * A merge that ran nothing again is timed by its pull request's run (`tested.ts`, G-2197).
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
 * has none, neither its own nor its pull request's.
 */
export const pickRuns = async (runs: readonly MainRun[], fetch: (run: MainRun, n: number) => boolean | Promise<boolean>, count: number): Promise<MainRun[]> => {
  const out: MainRun[] = [];
  for (const run of runs) {
    if (out.length === count) break;
    if (await fetch(run, out.length + 1)) out.push(run);
  }
  return out;
};

const run = promisify(execFile);
export const gh = async (...args: string[]): Promise<string> => (await run("gh", args, { encoding: "utf8", maxBuffer: 16 << 20 })).stdout;
export const api: Api = (path, jq) => gh("api", path, "--jq", jq);

/** Runs of `ci.yml` the API lists for `query`, newest first. */
export const listRuns = async (repo: string, query: string): Promise<MainRun[]> =>
  JSON.parse(await api(`repos/${repo}/actions/workflows/ci.yml/runs?${query}`, "[.workflow_runs[] | {id, sha: .head_sha, event, status, conclusion}]")) as MainRun[];

/** The newest `REFERENCE_WINDOW` finished runs of `ci.yml` on main. */
export const listMainRuns = (repo: string): Promise<MainRun[]> => listRuns(repo, `branch=main&status=completed&per_page=${REFERENCE_WINDOW}`);

/** The times of main's code at the run, its own `unit-times-*` or its pull request's, into `dir`; false (and no `dir`) when neither has any. */
export const downloadTimes = async (repo: string, of: MainRun, dir: string): Promise<boolean> => {
  const fetch = async (id: number): Promise<true | null> => {
    try {
      await gh("run", "download", String(id), "--repo", repo, "--pattern", "unit-times-*", "--dir", dir);
      return true;
    } catch {
      rmSync(dir, { recursive: true, force: true });
      return null;
    }
  };
  return (await timesOfMain(of, fetch, (sha) => testedRun(api, repo, sha))) !== null;
};

/** Downloads the reference runs, each into `dirOf(run, n)`; the runs found, newest first. */
export const downloadReference = async (repo: string, count: number, dirOf: (run: MainRun, n: number) => string, self?: number): Promise<MainRun[]> =>
  pickRuns(candidates(await listMainRuns(repo), self), (run, n) => downloadTimes(repo, run, dirOf(run, n)), count);

const arg = (name: string): string | undefined => {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
};

const main = async (): Promise<void> => {
  const dir = process.argv[2];
  if (!dir || dir.startsWith("--")) {
    console.error("usage: node tools/test-time/src/reference.ts <dir> [--runs 5] [--skip <run id>] [--repo owner/name]");
    process.exitCode = 2;
    return;
  }
  const repo = arg("--repo") ?? process.env.GITHUB_REPOSITORY ?? "rembednarczyk/SpinalTap";
  const skip = arg("--skip");
  mkdirSync(dir, { recursive: true });
  const found = await downloadReference(repo, Number(arg("--runs") ?? REFERENCE_RUNS), (_, n) => join(dir, String(n)), skip ? Number(skip) : undefined);
  for (const r of found) console.log(`run ${r.id} (main ${r.sha.slice(0, 7)}, ${r.event}, ${r.conclusion}): unit times downloaded`);
  console.log(`${found.length} run(s) of main with unit test times among the last ${REFERENCE_WINDOW} finished.`);
  const first = found[0];
  if (first && process.env.GITHUB_OUTPUT) {
    const server = process.env.GITHUB_SERVER_URL ?? "https://github.com";
    appendFileSync(process.env.GITHUB_OUTPUT, `reference=main ${first.sha.slice(0, 7)}, run ${server}/${repo}/actions/runs/${first.id}\n`);
  }
};

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) await main();
