/**
 * `pnpm lublin:pomiary --ref <ref> [--out <dir>] [--work <dir>] [--only reach,ring,tiles,heap,scan] [--runs 2] [--steps 30] [--bez-pamieci]`
 * (ADR-0122 P1): the measures of a Lublin step HEAD against a ref in one command, one after another, each into its own
 * file under `--out`: `reach:equal`, `ring:edge`, `tiles:measure`, the heap in node on the way start -> the quay's
 * east (with and without `release`, the median of `--runs` runs, each its own process, the trees interleaved) and the
 * glitch scan (the scan's test on HEAD, then `scan:diff <ref> report`). Writes `pomiary.json` and `pomiary.txt` (the
 * table of `pomiary-report.ts`) and prints the table. Exit 1 on a flag (a game not equal, misses, ghosts, new keys),
 * 2 when a measure failed to run (the others still run). The ref's side of `reach:equal` comes from the memory of
 * results (`tools/seki-cache`, ADR-0122 P22) when the ref's code tree was measured before (`baza: z pamięci <key>
 * (reach)`, `--bez-pamieci` measures it again); the heap and the tiles carry times, so both trees run anew each time.
 */
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { parseArgs } from "node:util";
import { type Checkout, closeCheckout, loadNow, openCheckout, repoRoot, run, tail, withCleanup } from "../../shots/src/checkout.ts";
import type { HeapProbeOptions, HeapRun } from "./heap-probe.ts";
import { type Pomiary, type Result, errorsOf, flagsOf, heapSideOf, pomiaryTable, reachOf, ringOf, scanOf, tilesOf } from "./pomiary-report.ts";

// ADR-0122 P11: --help before any work.
const HELP = `Pomiary kroku Lublina HEAD wobec refu jednym poleceniem (ADR-0122 P1): reach, ring, tiles, sterta, skan.
Użycie: pnpm lublin:pomiary --ref <ref> [--out <dir>] [--work <dir>] [--only reach,ring,tiles,heap,scan] [--runs 2] [--steps 30] [--bez-pamieci]
Wejście: reach:equal, ring:edge, tiles:measure, sterta node na drodze start -> wschód nabrzeża (mediana
  --runs przebiegów, drzewa na przemian) i skan glitchy (test skanu na HEAD, potem scan:diff <ref> report);
  strona refu w reach z pamięci wyników (tools/seki-cache), --bez-pamieci mierzy od nowa.
Wyjście: tabela; w --out pomiary.json, pomiary.txt i log każdego pomiaru.
Kody: 0 bez flag, 1 flaga (gra nierówna, chybienia, duchy, nowe klucze), 2 pomiar nie ruszył albo zły argument.`;
if (process.argv.includes("--help")) {
  console.log(HELP);
  process.exit(0);
}

const MEASURES = ["reach", "ring", "tiles", "heap", "scan"] as const;
type Measure = (typeof MEASURES)[number];
const USAGE = "usage: pnpm lublin:pomiary --ref <ref> [--out <dir>] [--work <dir>] [--only reach,ring,tiles,heap,scan] [--runs 2] [--steps 30] [--bez-pamieci]";
const { values: opt, positionals } = parseArgs({
  allowPositionals: true,
  options: { ref: { type: "string" }, out: { type: "string" }, work: { type: "string" }, only: { type: "string" }, runs: { type: "string" }, steps: { type: "string" }, "bez-pamieci": { type: "boolean" } },
});
if (!opt.ref || positionals.length > 0) {
  console.error(USAGE);
  process.exit(2);
}
const only = new Set((opt.only ?? MEASURES.join(",")).split(",").filter(Boolean));
for (const m of only) if (!(MEASURES as readonly string[]).includes(m)) throw new Error(`--only ${m}: one of ${MEASURES.join(", ")}`);
const runs = Number(opt.runs ?? 2);
const steps = Number(opt.steps ?? 30);
if (!Number.isInteger(runs) || runs < 1 || !Number.isInteger(steps) || steps < 0) throw new Error(`--runs ${opt.runs} (at least 1) or --steps ${opt.steps} (a whole number)`);
const root = repoRoot();
const git = (...args: string[]): string => spawnSync("git", args, { cwd: root, encoding: "utf8" }).stdout.trim();
// Every measure reads the same commits, also when the ref (a shared origin/main) moves during the run.
const ref = git("rev-parse", "--verify", "--quiet", `${opt.ref}^{commit}`);
if (!ref) {
  console.error(`lublin:pomiary: ${opt.ref}: not a commit`);
  process.exit(2);
}
const dirty = git("status", "--porcelain", "--untracked-files=no") !== "";
const names = { head: `${git("rev-parse", "--short=8", "HEAD")}${dirty ? "+zmiany" : ""}`, ref: `${opt.ref} ${ref.slice(0, 8)}` };
const out = resolve(opt.out ?? join(tmpdir(), "lublin-pomiary"));
const work = resolve(opt.work ?? join(out, "work"));
const SRC = join(root, "tools/review-probes/src");
mkdirSync(out, { recursive: true });

const seconds = (t0: number): number => Math.round((Date.now() - t0) / 1000);
const firstLine = (e: unknown): string => String((e as Error).message ?? e).split("\n")[0]!;

/** Runs a measure's command with its output in `<out>/<log>`; its exit code, or throws when it is not one of `ok`. */
const command = (args: readonly string[], log: string, ok: readonly number[], cmd = process.execPath): number => {
  const file = join(out, log);
  writeFileSync(file, "");
  const code = run(cmd, args, { cwd: root, log: file });
  if (!ok.includes(code)) throw new Error(`${args.slice(0, 2).join(" ")} exited ${code}; log ${file}:\n${tail(file, 10)}`);
  return code;
};

/** The measures whose ref side came from the memory of results (`tools/seki-cache`): the measure and the key. */
const fromMemory: Record<string, string> = {};

const reach = () => {
  const t0 = Date.now();
  command([join(SRC, "reach-equal.ts"), ref, "--work", work, "--out", join(out, "reach-equal.json"), ...(opt["bez-pamieci"] ? ["--bez-pamieci"] : [])], "reach-equal.log", [0, 1]);
  const json = JSON.parse(readFileSync(join(out, "reach-equal.json"), "utf8")) as Parameters<typeof reachOf>[0] & { baseFromMemory?: string | null };
  if (json.baseFromMemory) fromMemory.reach = json.baseFromMemory;
  return reachOf(json, seconds(t0));
};

const ring = () => {
  const t0 = Date.now();
  command([join(SRC, "ring-edge.ts"), ref, "--out", join(out, "ring-edge.txt")], "ring-edge.log", [0, 1]);
  return ringOf(readFileSync(join(out, "ring-edge.txt"), "utf8"), seconds(t0));
};

const tiles = () => {
  const t0 = Date.now();
  command([join(SRC, "tiles-measure.ts"), "--ref", ref, "--work", work, "--out", join(out, "tiles-measure.json")], "tiles-measure.log", [0, 1]);
  return tilesOf(JSON.parse(readFileSync(join(out, "tiles-measure.json"), "utf8")), seconds(t0));
};

/** One heap run in the checkout `c`, in its own Vitest (its own process, so its own heap). */
const heapRun = (c: Checkout, tag: string, release: boolean): HeapRun => {
  const dir = join(out, "heap");
  const json = join(dir, `${tag}.json`);
  const log = join(dir, `${tag}.log`);
  const options: HeapProbeOptions = { root: c.dir, out: json, release, steps };
  const test = join(dir, `${tag}.probe.test.mjs`);
  writeFileSync(test, `import { runHeapProbe } from ${JSON.stringify(join(SRC, "heap-probe.ts"))};\ntest("heap ${tag}", async () => { await runHeapProbe(${JSON.stringify(options)}, () => vi.resetModules()); });\n`);
  const config = join(dir, `${tag}.vitest.config.mjs`);
  const setup = join(c.dir, "tools/osm-import/src/tiles-install.ts");
  const test_ = { include: [test], setupFiles: existsSync(setup) ? [setup] : [], environment: "node", globals: true, testTimeout: 1_800_000, hookTimeout: 600_000, pool: "forks" };
  writeFileSync(config, `export default ${JSON.stringify({ root: c.dir, server: { fs: { allow: ["/"] } }, test: test_ })};\n`);
  const code = run("pnpm", ["exec", "vitest", "run", "--config", config], { cwd: c.dir, log, env: { ...process.env, VITEST_MAX_WORKERS: "1" } });
  if (code !== 0 || !existsSync(json)) throw new Error(`the heap probe of ${c.ref} (${c.dir}) exited ${code}; log ${log}:\n${tail(log, 20)}`);
  return JSON.parse(readFileSync(json, "utf8")) as HeapRun;
};

const heap = async () => {
  const t0 = Date.now();
  mkdirSync(join(out, "heap"), { recursive: true });
  const opened: Checkout[] = [];
  const close = () => {
    for (const c of opened) closeCheckout(root, c, join(out, "heap", "close.log"));
    opened.length = 0;
  };
  const sides = await withCleanup(close, () => {
    const trees = ["HEAD", ref].map((r, i) => {
      const c = openCheckout(root, r, work, `heap-${i ? "ref" : "head"}`, join(out, "heap", "checkout.log"));
      opened.push(c);
      return c;
    });
    const got: [HeapRun[], HeapRun[]] = [[], []];
    // Interleaved, so a burst of the machine's load falls on both trees.
    for (let k = 1; k <= runs; k++) for (const release of [false, true]) trees.forEach((c, i) => got[i]!.push(heapRun(c, `${i ? "ref" : "head"}-${release ? "release" : "plain"}-${k}`, release)));
    return got;
  });
  writeFileSync(join(out, "heap.json"), `${JSON.stringify({ head: sides[0], ref: sides[1] }, null, 1)}\n`);
  return { head: heapSideOf(sides[0]), ref: heapSideOf(sides[1]), seconds: seconds(t0) };
};

const scan = () => {
  const t0 = Date.now();
  const report = join(root, "reports/glitch-scan.json");
  // The scan's test fails on a kind that grows; its report is written before, so its code is not the measure's.
  command(["exec", "vitest", "run", "tools/glitch-scan/test/glitch-scan.test.ts"], "scan-test.log", [0, 1], "pnpm");
  if (!existsSync(report) || statSync(report).mtimeMs < t0) throw new Error(`the scan wrote no ${report}; log ${join(out, "scan-test.log")}`);
  command([join(root, "tools/glitch-scan/src/scan-diff.ts"), ref, "report"], "scan-diff.txt", [0]);
  return scanOf(readFileSync(join(out, "scan-diff.txt"), "utf8"), seconds(t0));
};

const RUN: Record<Measure, () => unknown> = { reach, ring, tiles, heap, scan };

const main = async (): Promise<number> => {
  const t0 = Date.now();
  const load0 = loadNow();
  const results: Partial<Record<Measure, Result<object>>> = {};
  for (const m of MEASURES) {
    if (!only.has(m)) continue;
    console.error(`lublin:pomiary: ${m} (load ${loadNow()})…`);
    try {
      results[m] = (await RUN[m]()) as object;
    } catch (e) {
      results[m] = { error: firstLine(e) };
      console.error(`lublin:pomiary: ${m}: ${(e as Error).message}`);
    }
  }
  const p = { ...names, load: { start: load0, end: loadNow() }, seconds: seconds(t0), ...results } as Pomiary;
  const text = pomiaryTable(p);
  const memory = Object.entries(fromMemory).map(([m, key]) => `baza: z pamięci ${key} (${m})`);
  writeFileSync(join(out, "pomiary.json"), `${JSON.stringify({ ...p, baseFromMemory: fromMemory, flags: flagsOf(p), errors: errorsOf(p) }, null, 1)}\n`);
  writeFileSync(join(out, "pomiary.txt"), `${[text, ...memory].join("\n")}\n`);
  console.log(`${[text, ...memory].join("\n")}\ndane: ${join(out, "pomiary.json")}`);
  return errorsOf(p).length ? 2 : flagsOf(p).length ? 1 : 0;
};

try {
  process.exitCode = await main();
} catch (e) {
  console.error(`lublin:pomiary: błąd: ${(e as Error).message}`);
  process.exitCode = 2;
}
