/**
 * Microbenchmarks of the hot content memories, HEAD against a ref (ADR-0122 P7):
 *
 *   pnpm bench:memo --ref <ref> --out <dir> [--calls 2000000] [--runs 5] [--rounds 2] [--floor 30]
 *
 * The cases are in `memo-cases.ts` (perChunk, cells, parked cars, terrain, crowd, street props,
 * lazy points, footGroundAt, furnitureNear, barriersNear). Each tree runs `--rounds` probes
 * (`memo-probe.ts`, one Vitest process each, the order alternating HEAD ref, ref HEAD, ...); a
 * probe gives every case the median of `--runs` runs of `--calls` calls. A tree's value is the
 * lowest of its rounds; the noise of a case is the gap between the rounds of the same tree, and
 * a change is flagged past max(`--floor`, noise) (`memo-stats.ts`). `HEAD` is the current
 * checkout as it is; the ref goes into a detached worktree under `--work`, removed at the end.
 * `--ref HEAD` measures the same tree against itself: the floor's calibration.
 *
 * Out: `<out>/bench-memo.json` (rounds, every run, rows) and `<out>/bench-memo.txt` (the table).
 */
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { closeCheckout, loadNow, must, openCheckout, repoRoot, withCleanup, type Checkout } from "../../shots/src/checkout.ts";
import { compareMemo, memoTable, type Round } from "./memo-stats.ts";
import { pairOrder, waitForLoad } from "./stats.ts";

// ADR-0122 P11: --help before any work.
const HELP = `Mikrobenchmarki gorących pamięci treści, HEAD wobec refu (ADR-0122 P7), przypadki w memo-cases.ts.
Użycie: pnpm bench:memo --ref <ref> --out <dir> [--calls 2000000] [--runs 5] [--rounds 2] [--floor 30]
  [--max-load 4] [--max-wait 1800] [--work <dir>]   (--ref HEAD: kalibracja progu na tym samym drzewie)
Wejście: HEAD to bieżące drzewo, ref idzie do worktree w --work; rundy naprzemienne HEAD/ref, jeden Vitest na rundę.
Wyjście: tabela przypadków (zmiana flagowana ponad max(--floor, szum rund)); <out>/bench-memo.json i bench-memo.txt.
Kody: 0 gotowe, 1 nieudany przebieg, 2 zły argument (--rounds co najmniej 2).`;
if (process.argv.includes("--help")) {
  console.log(HELP);
  process.exit(0);
}

const USAGE = "usage: pnpm bench:memo --ref <ref> --out <dir> [--calls 2000000] [--runs 5] [--rounds 2] [--floor 30] [--max-load 4] [--max-wait 1800] [--work <dir>]";

const { values: opt } = parseArgs({
  options: {
    ref: { type: "string" },
    out: { type: "string" },
    calls: { type: "string", default: "2000000" },
    runs: { type: "string", default: "5" },
    rounds: { type: "string", default: "2" },
    floor: { type: "string", default: "30" },
    "max-load": { type: "string", default: "4" },
    "max-wait": { type: "string", default: "1800" },
    work: { type: "string" },
  },
});
if (!opt.ref || !opt.out || Number(opt.rounds) < 2) {
  console.error(`${USAGE}\n(--rounds at least 2: the noise comes from the rounds of the same tree)`);
  process.exit(2);
}
const ref = opt.ref;
const out = resolve(opt.out);
const rounds = Number(opt.rounds);
const floorPct = Number(opt.floor);
const root = repoRoot();
const work = resolve(opt.work ?? process.env.BENCH_WORK ?? join(tmpdir(), "bench-memo-work"));
const log = join(out, "bench-memo.log");
const toolDir = dirname(fileURLToPath(import.meta.url));
const probeName = `bench-memo-probe-${process.pid}.test.ts`;

const placed: string[] = [];
const open: Checkout[] = [];
const cleanup = () => {
  for (const f of placed.splice(0)) rmSync(f, { force: true });
  for (const c of open.splice(0)) closeCheckout(root, c, log);
};

interface ProbeOut {
  readonly round: Round;
  readonly runs: Readonly<Record<string, readonly number[]>>;
  readonly missing: Readonly<Record<string, string>>;
}

/** One probe in a tree: its file in `packages/sim/test`, one Vitest run, the round read back. */
const probe = (dir: string, tag: string): ProbeOut => {
  const file = join(dir, "packages/sim/test", probeName);
  const json = join(out, `probe-${tag}.json`);
  copyFileSync(join(toolDir, "memo-probe.ts"), file);
  placed.push(file);
  rmSync(json, { force: true });
  const env = { ...process.env, BENCH_MEMO_TOOL: toolDir, BENCH_MEMO_SIM: join(dir, "packages/sim/src"), BENCH_MEMO_CALLS: opt.calls, BENCH_MEMO_RUNS: opt.runs, BENCH_MEMO_OUT: json };
  try {
    must("pnpm", ["exec", "vitest", "run", relative(dir, file)], { cwd: dir, log, env });
  } finally {
    rmSync(file, { force: true });
  }
  return JSON.parse(readFileSync(json, "utf8")) as ProbeOut;
};

const main = async (): Promise<number> => {
  mkdirSync(out, { recursive: true });
  const head = openCheckout(root, "HEAD", work, "memo-head", log);
  const base = openCheckout(root, ref, work, "memo-ref", log);
  open.push(base);
  const dirs = { A: head.dir, B: base.dir } as const;
  const done = { A: [] as Round[], B: [] as Round[] };
  const detail: object[] = [];
  for (let i = 0; i < rounds; i++) {
    for (const side of pairOrder(i)) {
      const gate = await waitForLoad(loadNow, (ms) => new Promise((r) => setTimeout(r, ms)), Number(opt["max-load"]), Number(opt["max-wait"]) * 1000);
      const tag = `${side === "A" ? "head" : "ref"}-${i + 1}`;
      const p = probe(dirs[side], tag);
      done[side].push(p.round);
      detail.push({ tree: tag, loadStart: gate.load, loadEnd: loadNow(), waitedOut: gate.waitedOut, ...p });
      console.log(`round ${tag}: load ${gate.load}-${loadNow()}${gate.waitedOut ? " (over the limit)" : ""}`);
    }
  }
  const rows = compareMemo(done.A, done.B, floorPct);
  const side = (c: Checkout) => ({ ref: c.ref, sha: c.sha, dirty: c.dirty });
  const tree = (c: Checkout) => `${c.ref} ${c.sha.slice(0, 8)}${c.dirty ? " (ze zmianami)" : ""}`;
  const table = `HEAD ${tree(head)} wobec ref ${tree(base)}: ${rounds} rundy na drzewo, mediana z ${opt.runs} przebiegów po ${opt.calls} wywołań, próg ${floorPct}%\n${memoTable(rows)}`;
  const meta = { tool: "bench-memo", HEAD: side(head), ref: side(base), calls: Number(opt.calls), runs: Number(opt.runs), rounds, floorPct };
  writeFileSync(join(out, "bench-memo.json"), `${JSON.stringify({ ...meta, rows, rounds: detail }, null, 1)}\n`);
  writeFileSync(join(out, "bench-memo.txt"), `${table}\n`);
  console.log(table);
  const flagged = rows.filter((r) => r.flag === "wolniej" || r.flag === "szybciej").length;
  console.log(`${flagged} of ${rows.length} past the noise (floor ${floorPct}%); report ${join(out, "bench-memo.json")}`);
  return 0;
};

process.exitCode = await withCleanup(cleanup, main);
