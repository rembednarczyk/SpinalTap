import { execFile } from "node:child_process";
import { appendFileSync, existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";
import { gunzipSync, gzipSync } from "node:zlib";
import { shards } from "./artifacts.ts";
import { candidates, REFERENCE_WINDOW, type MainRun } from "./reference.ts";
import { medianTimes } from "./refresh.ts";
import { type Times, type TimesFile, filePace, isSlower, mergeTimes } from "./times.ts";

/**
 * The newest times of the test files for the shards' split (decision of the user 28.12: 9 of 33 failed
 * runs were the 20 min limit of a shard or the time gate, over committed times nobody had refreshed).
 * `node tools/test-time/src/fresh.ts <file with the changed paths, one a line>` in job What changed of `ci.yml`: the median of the newest runs of
 * main, and for the files the pull request adds, changes or slows down the time of its own earlier
 * run, a shard cancelled at its limit included. One value for the whole run goes out as the job's
 * output `times`, so every shard reads the same bytes; it fails or finds nothing: no output, and every
 * shard splits by the committed file. The sequencer reads it from `TEST_TIME_FRESH`.
 */

export const FRESH_MAIN_RUNS = 3;
/** The pull request's earlier runs that are read, newest first. */
export const FRESH_OWN_RUNS = 3;
/** Runs asked at once: a docs-only run of main holds no times and costs one question. */
const AT_ONCE = 6;
/** An environment value may have 128 KiB on Linux; 2000 files take about 25 KB packed. */
export const PACKED_MAX = 100_000;

export interface Fresh {
  /** Where the times come from, for the log. */
  readonly runs: readonly number[];
  readonly files: Readonly<Record<string, number>>;
}

export const packFresh = (f: Fresh): string => gzipSync(JSON.stringify(f), { level: 9 }).toString("base64");

/** The times of `TEST_TIME_FRESH`, or null when it holds none that can be read: the same in every shard, which all get one value. */
export const unpackFresh = (text: string | undefined): Fresh | null => {
  if (!text) return null;
  try {
    const f = JSON.parse(gunzipSync(Buffer.from(text, "base64")).toString("utf8")) as Partial<Fresh>;
    const files = Object.entries(f.files ?? {});
    return files.length > 0 && files.every(([, ms]) => typeof ms === "number" && ms >= 0) ? { runs: f.runs ?? [], files: f.files! } : null;
  } catch {
    return null;
  }
};

const atPace = (t: Times, pace: number): Times => Object.fromEntries(Object.entries(t).map(([f, x]) => [f, { ms: x.ms / pace, importMs: x.importMs / pace }]));

/**
 * Main's medians with the change's own times over them, newest run first in `own`: of a file main has
 * no time of, one the change touches (`changed`), and one it slows down (`isSlower`, the time gate's
 * measure). Every shard's times are first brought to main's pace (`filePace`): the runners differ up
 * to 1.72 times, and a file's time is not to depend on the machine it met.
 */
export const freshTimes = (main: readonly (readonly TimesFile[])[], own: readonly (readonly TimesFile[])[], changed: ReadonlySet<string>): Record<string, number> => {
  const asBase = (files: Readonly<Record<string, number>>): Times => Object.fromEntries(Object.entries(files).map(([f, ms]) => [f, { ms, importMs: 0 }]));
  const raw = asBase(medianTimes(main.map(mergeTimes)));
  const files = medianTimes(main.map((run) => mergeTimes(run.map((s) => ({ files: atPace(s.files, filePace(raw, s.files)) })))));
  const base = asBase(files);
  const seen = new Set<string>();
  for (const run of own)
    for (const shard of run) {
      const pace = filePace(base, shard.files);
      for (const [f, t] of Object.entries(shard.files)) {
        if (seen.has(f)) continue;
        seen.add(f);
        if (!base[f] || changed.has(f) || isSlower(base[f], t, pace)) files[f] = t.ms / pace;
      }
    }
  return Object.fromEntries(Object.entries(files).map(([f, ms]) => [f, Math.round(ms)]));
};

/** The job's output: the packed times, or null when there is nothing of main's or it is too long for one value. */
export const outputOf = (mainRuns: number, f: Fresh, packed = packFresh(f)): string | null => (mainRuns > 0 && Object.keys(f.files).length > 0 && packed.length <= PACKED_MAX ? packed : null);

const run = promisify(execFile);
const gh = async (...args: string[]): Promise<string> => (await run("gh", args, { encoding: "utf8", maxBuffer: 16 << 20 })).stdout;

const listRuns = async (repo: string, query: string): Promise<MainRun[]> =>
  JSON.parse(await gh("api", `repos/${repo}/actions/workflows/ci.yml/runs?${query}`, "--jq", "[.workflow_runs[] | {id, sha: .head_sha, event, status, conclusion}]")) as MainRun[];

/** The first `count` of `ids` with times, in their order; `fetch` gives a run's shards, none when it has no times. */
export const firstWithTimes = async (ids: readonly number[], count: number, fetch: (id: number) => Promise<TimesFile[]>): Promise<{ id: number; shards: TimesFile[] }[]> => {
  const found: { id: number; shards: TimesFile[] }[] = [];
  for (let i = 0; i < ids.length && found.length < count; i += AT_ONCE) {
    const some = await Promise.all(ids.slice(i, i + AT_ONCE).map(async (id) => ({ id, shards: await fetch(id) })));
    found.push(...some.filter((r) => r.shards.length > 0));
  }
  return found.slice(0, count);
};

const main = async (): Promise<void> => {
  const { GITHUB_REPOSITORY: repo = "rembednarczyk/SpinalTap", GITHUB_RUN_ID: self, GITHUB_OUTPUT: output, GITHUB_SHA: sha, HEAD_BRANCH: head } = process.env;
  const dir = mkdtempSync(join(tmpdir(), "fresh-times-"));
  const fetch = async (id: number): Promise<TimesFile[]> => {
    const to = join(dir, String(id));
    try {
      await gh("run", "download", String(id), "--repo", repo, "--pattern", "unit-times-*", "--pattern", "split-times-*", "--dir", to);
      return shards(to);
    } catch {
      return [];
    }
  };
  // A push to main: the merged pull request timed its new files.
  const ownBranch = async (): Promise<string> => head || (sha ? (await gh("api", `repos/${repo}/commits/${sha}/pulls`, "--jq", ".[0].head.ref // empty").catch(() => "")).trim() : "");
  const ofMain = async (): Promise<{ id: number; shards: TimesFile[] }[]> =>
    firstWithTimes(candidates(await listRuns(repo, `branch=main&status=completed&per_page=${REFERENCE_WINDOW}`), Number(self)).map((r) => r.id), FRESH_MAIN_RUNS, fetch);
  const ofOwn = async (): Promise<{ id: number; shards: TimesFile[] }[]> => {
    const branch = await ownBranch();
    if (!branch || branch === "main") return [];
    const runs = await listRuns(repo, `branch=${encodeURIComponent(branch)}&event=pull_request&per_page=${AT_ONCE}`);
    return firstWithTimes(runs.map((r) => r.id).filter((id) => id !== Number(self)), FRESH_OWN_RUNS, fetch);
  };
  try {
    const [mains, own] = await Promise.all([ofMain(), ofOwn()]);
    const list = process.argv[2];
    const changed = new Set(list && existsSync(list) ? readFileSync(list, "utf8").split("\n").filter(Boolean) : []);
    const files = freshTimes(mains.map((r) => r.shards), own.map((r) => r.shards), changed);
    const packed = outputOf(mains.length, { runs: [...mains, ...own].map((r) => r.id), files });
    console.log(`Times of ${Object.keys(files).length} test files: main ${mains.map((r) => r.id).join(", ") || "none"}; this change ${own.map((r) => r.id).join(", ") || "none"}; ${packed?.length ?? 0} characters packed.`);
    if (packed === null) console.log("No times go out: the shards split by the committed ones.");
    else if (output) appendFileSync(output, `times=${packed}\n`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) await main();
