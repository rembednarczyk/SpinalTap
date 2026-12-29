import { mkdirSync, mkdtempSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { shards } from "./artifacts.ts";
import { downloadReference } from "./reference.ts";
import { type SplitTimes, SPLIT_TIMES_PATH, splitByHash, splitByTime } from "./split.ts";
import { type Times, mergeTimes } from "./times.ts";

/**
 * Refresh of the committed times of the unit shards' split (ADR-0109):
 * `pnpm test-time:refresh [--runs 5] [--dir <download dir>] [--from <dir>] [--repo owner/name]`.
 * Downloads the `unit-times-*` artifacts of the newest runs of main that have them (as job Unit
 * test time in `ci.yml`, `reference.ts`, with `gh`), writes the median time of every file to
 * `tools/test-time/data/file-times.json`, and prints each run's shards split by Vitest's hash and by
 * these times. `--from` reads runs downloaded before (`<n>-<run id>-<sha>` directories) instead.
 */

// ADR-0122 P11: the help (`--help`, at the top of main).
const HELP = `Odświeża zapisane czasy plików testów do podziału shardów CI (ADR-0109) z artefaktów przebiegów main.
Użycie: pnpm test-time:refresh [--runs 5] [--dir <katalog pobrań>] [--from <katalog>] [--repo owner/nazwa]
Wejście: artefakty unit-times-* najnowszych przebiegów main przez gh (albo pobrane wcześniej w --from,
  katalogi <n>-<id>-<sha>).
Wyjście: tools/test-time/data/file-times.json (mediana na plik); podział shardów każdego przebiegu.
Kody: 0 gotowe, 1 brak przebiegów z czasami albo błąd gh.`;

export const REFRESH_RUNS = 5;

/** Median ms of every file over the runs that have it (one merged `Times` a run). */
export const medianTimes = (runs: readonly Times[]): Record<string, number> => {
  const all = new Map<string, number[]>();
  for (const run of runs) for (const [file, t] of Object.entries(run)) all.set(file, [...(all.get(file) ?? []), t.ms]);
  const out: Record<string, number> = {};
  for (const file of [...all.keys()].sort()) {
    const v = all.get(file)!.sort((a, b) => a - b);
    const mid = Math.floor(v.length / 2);
    out[file] = v.length % 2 === 1 ? v[mid]! : Math.round((v[mid - 1]! + v[mid]!) / 2);
  }
  return out;
};

/** One line a file, so a refresh reads as a diff of the files whose times moved. */
export const formatSplitTimes = (t: SplitTimes): string => {
  const files = Object.keys(t.files).sort();
  const lines = files.map((f, i) => `  ${JSON.stringify(f)}: ${t.files[f]}${i < files.length - 1 ? "," : ""}`);
  return `{\n "runs": ${JSON.stringify(t.runs)},\n "files": {\n${lines.join("\n")}\n }\n}\n`;
};

/** Each shard's sum, ms, when `times` is split as `shardOf` says. */
export const loads = (paths: readonly string[], shardOf: readonly number[], times: Times, count: number): number[] => {
  const out = new Array<number>(count).fill(0);
  paths.forEach((p, i) => (out[shardOf[i]!]! += times[p]?.ms ?? 0));
  return out;
};

interface Run {
  readonly id: number;
  readonly sha: string;
  /** Each shard's times as that shard wrote them. */
  readonly shards: readonly Times[];
}

const arg = (name: string): string | undefined => {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
};

const download = async (repo: string, dir: string, count: number): Promise<void> => {
  // The same runs as the time gate's reference (`reference.ts`): any run of main with unit times.
  for (const run of await downloadReference(repo, count, (r, n) => join(dir, `${n}-${r.id}-${r.sha.slice(0, 7)}`)))
    console.log(`run ${run.id} (main ${run.sha.slice(0, 7)}, ${run.conclusion}): unit times downloaded`);
};

const readRuns = (dir: string): Run[] =>
  readdirSync(dir)
    .filter((d) => statSync(join(dir, d)).isDirectory() && /^\d+-\d+-[0-9a-f]+$/.test(d))
    .sort((a, b) => a.localeCompare(b, "en", { numeric: true }))
    .map((d) => {
      const [, id, sha] = d.split("-");
      return { id: Number(id), sha: sha!, shards: shards(join(dir, d)).map((s) => mergeTimes([s])) };
    })
    .filter((r) => r.shards.length > 0);

const s = (ms: number): string => (ms / 60_000).toFixed(1);

const report = (runs: readonly Run[], data: SplitTimes): void => {
  console.log("\nFile time a shard [min]: as it ran (Vitest's hash) | by the committed times (LPT) | largest shard before -> after");
  for (const run of runs) {
    const times = mergeTimes(run.shards.map((files) => ({ files })));
    const paths = Object.keys(times).sort();
    const count = run.shards.length;
    const ran = run.shards.map((t) => Object.values(t).reduce((sum, f) => sum + f.ms, 0));
    const hash = loads(paths, splitByHash(paths, count), times, count);
    const lpt = loads(paths, splitByTime(paths.map((p) => ({ key: p, path: p })), data.files, count).shardOf, times, count);
    const same = hash.every((h, i) => h === ran[i]) ? "" : ` (hash split here ${hash.map(s).join(" / ")})`;
    console.log(`run ${run.id} (${run.sha}): ${ran.map(s).join(" / ")}${same} | ${lpt.map(s).join(" / ")} | ${s(Math.max(...ran))} -> ${s(Math.max(...lpt))}`);
  }
};

const main = async (): Promise<void> => {
  if (process.argv.includes("--help")) {
    console.log(HELP);
    process.exit(0);
  }
  const repo = arg("--repo") ?? process.env.GITHUB_REPOSITORY ?? "rembednarczyk/SpinalTap";
  const from = arg("--from");
  const dir = from ?? arg("--dir") ?? mkdtempSync(join(tmpdir(), "unit-times-"));
  if (!from) {
    mkdirSync(dir, { recursive: true });
    await download(repo, dir, Number(arg("--runs") ?? REFRESH_RUNS));
  }
  const runs = readRuns(dir);
  if (runs.length === 0) {
    console.error(`No unit times under ${dir}: nothing written.`);
    process.exitCode = 1;
    return;
  }
  const data: SplitTimes = {
    runs: runs.map((r) => ({ id: r.id, sha: r.sha })),
    files: medianTimes(runs.map((r) => mergeTimes(r.shards.map((files) => ({ files }))))),
  };
  const out = resolve(arg("--out") ?? SPLIT_TIMES_PATH);
  writeFileSync(out, formatSplitTimes(data));
  console.log(`${out}: ${Object.keys(data.files).length} files, median of ${runs.length} run(s) of main (downloads in ${dir}).`);
  report(runs, data);
};

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) await main();
