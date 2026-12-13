/**
 * `pnpm reach:equal <ref> [--points START,QUAY,2300:100] [--steps 900] [--cell 7.3] [--work <dir>] [--out <file>] [--bez-pamieci]`:
 * whether the game per chunk is the ref's to the bit (the review of an ADR-0115 step by the verifier and the curator,
 * decision of 12.12, instead of a probe written anew each time). The same probe (`reach-probe.ts`) reads the current
 * checkout (`HEAD`, uncommitted changes included) and the ref (a detached worktree under `--work`, removed after), each
 * in Vitest inside the checkout; the results are compared reader by reader (`reach-diff.ts`), and each with itself in
 * the other order and with the chunk alone. Prints `reach:equal: równe (…)`, or the differences (where, reader, the
 * first differing element), exit 1. Each tree's result (HEAD's with its uncommitted changes) is kept in the shared
 * memory of results (`tools/seki-cache`, ADR-0122 P22, keyed by the tree of the code) for the next run with the same
 * probe and options; a ref's read back prints `baza: z pamięci <key>`, `--bez-pamieci` works it out again.
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { spawnSync } from "node:child_process";
import { type Checkout, closeCheckout, openCheckout, repoRoot, run, tail, withCleanup } from "../../shots/src/checkout.ts";
import { CODE_PATHS, type CacheSpec, remember, toolVersion, treeOf, workTreeOf } from "../../seki-cache/src/cache.ts";
import { reachDifferences, reachReport } from "./reach-diff.ts";
import { CELL_QUERIES, CHUNK_READERS, DEFAULT_POINTS, type ProbeOptions, type ProbeRun, parsePoints } from "./reach-probe.ts";

// ADR-0122 P11: --help before any work.
const HELP = `Czy gra per chunk jest bit w bit taka jak w refie (przegląd kroku ADR-0115): ta sama sonda na HEAD i refie.
Użycie: pnpm reach:equal <ref> [--points START,QUAY,x:z] [--steps 900] [--cell 7.3] [--work <dir>] [--out <plik>] [--bez-pamieci]
Wejście: HEAD to bieżące drzewo ze zmianami, ref idzie do worktree w --work (usuwany); wynik każdego drzewa
  wraca ze wspólnej pamięci (tools/seki-cache, „baza: z pamięci <klucz>”), --bez-pamieci liczy od nowa.
Wyjście: „reach:equal: równe (…)” albo różnice (gdzie, czytnik, pierwszy różny element); JSON do --out.
Kody: 0 równe, 1 różnice, 2 zły argument albo błąd sondy.`;
if (process.argv.includes("--help")) {
  console.log(HELP);
  process.exit(0);
}

const USAGE = "usage: pnpm reach:equal <ref> [--points START,QUAY,x:z] [--steps 900] [--cell 7.3] [--work <dir>] [--out <file>] [--bez-pamieci]";
const { values: opt, positionals } = parseArgs({
  allowPositionals: true,
  options: { points: { type: "string" }, steps: { type: "string" }, cell: { type: "string" }, work: { type: "string" }, out: { type: "string" }, "no-cache": { type: "boolean" }, "bez-pamieci": { type: "boolean" } },
});
if (positionals.length !== 1) {
  console.error(USAGE);
  process.exit(2);
}
const ref = positionals[0]!;
const points = opt.points ? parsePoints(opt.points) : DEFAULT_POINTS;
const steps = Number(opt.steps ?? 900);
const cell = Number(opt.cell ?? 7.3);
if (!Number.isInteger(steps) || steps < 0 || !(cell >= 1)) throw new Error(`--steps ${opt.steps} (a whole number) or --cell ${opt.cell} (at least 1 m)`);
const root = repoRoot();
const work = resolve(opt.work ?? process.env.REACH_WORK ?? join(tmpdir(), "reach-equal-work"));
const scratch = join(work, `reach-equal-${process.pid}`);
const PROBE = join(root, "tools/review-probes/src/reach-probe.ts");
/** A tree's result in the shared memory (`tools/seki-cache`): the tree of the code, the probe's sources and the options. */
const VERSION = toolVersion(["reach-probe.ts", "reach-equal.ts"].map((f) => join(root, "tools/review-probes/src", f)));
const cacheOf = (tree: string | null): CacheSpec => ({ tool: "reach-equal", tree, version: VERSION, args: { points, steps, cell }, off: opt["bez-pamieci"] === true || opt["no-cache"] === true });

/** Runs the probe in the checkout `c` through its own Vitest; its result. */
const probe = (c: Checkout, tag: string): ProbeRun => {
  const out = join(scratch, `${tag}.json`);
  const log = join(scratch, `${tag}.log`);
  const options: Omit<ProbeOptions, "out"> = { root: c.dir, points, steps, cell };
  const test = join(scratch, `${tag}.probe.test.mjs`);
  writeFileSync(
    test,
    `import { runReachProbe } from ${JSON.stringify(PROBE)};\n` +
      `test("reach:equal ${tag}", async () => { await runReachProbe({ ...${JSON.stringify(options)}, out: ${JSON.stringify(out)} }, () => vi.resetModules()); });\n`,
  );
  const config = join(scratch, `${tag}.vitest.config.mjs`);
  const setup = join(c.dir, "tools/osm-import/src/tiles-install.ts");
  writeFileSync(
    config,
    `export default ${JSON.stringify({ root: c.dir, server: { fs: { allow: ["/"] } }, test: { include: [test], setupFiles: existsSync(setup) ? [setup] : [], environment: "node", globals: true, testTimeout: 3_600_000, hookTimeout: 600_000, pool: "forks" } })};\n`,
  );
  const t0 = Date.now();
  const code = run("pnpm", ["exec", "vitest", "run", "--config", config], { cwd: c.dir, log, env: { ...process.env, VITEST_MAX_WORKERS: "1" } });
  if (code !== 0 || !existsSync(out)) throw new Error(`the probe of ${c.ref} (${c.dir}) exited ${code}; log ${log}:\n${tail(log, 30)}`);
  console.error(`reach:equal: ${c.ref} ${c.sha.slice(0, 8)}${c.dirty ? "+zmiany" : ""} w ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  return JSON.parse(readFileSync(out, "utf8")) as ProbeRun;
};

/** The commit of a ref, or null when it is not one. */
const shaOf = (refName: string): string | null => {
  const r = spawnSync("git", ["rev-parse", "--verify", "--quiet", `${refName}^{commit}`], { cwd: root, encoding: "utf8" });
  return r.status === 0 ? r.stdout.trim() : null;
};

/** The result of `refName`: from the memory (HEAD's with its uncommitted changes), else probed in its checkout and remembered. */
const resultOf = (refName: string, tag: string, opened: Checkout[]): { run: ProbeRun; sha: string; dirty: boolean; memory: string | null } => {
  const dirty = refName === "HEAD" && spawnSync("git", ["status", "--porcelain", "--", "packages"], { cwd: root, encoding: "utf8" }).stdout.trim() !== "";
  const sha = shaOf(refName);
  if (sha === null) throw new Error(`${refName}: not a commit`);
  const tree = refName === "HEAD" ? workTreeOf(root, CODE_PATHS) : treeOf(root, refName, CODE_PATHS);
  const got = remember(
    cacheOf(tree),
    () => {
      const c = openCheckout(root, refName, work, `reach-${tag}`, join(scratch, `${tag}-checkout.log`));
      opened.push(c);
      return probe(c, tag);
    },
    (v) => typeof v === "object" && v !== null,
  );
  if (got.hit) console.error(`reach:equal: ${refName} ${sha.slice(0, 8)}: ${refName === "HEAD" ? "z pamięci" : "baza: z pamięci"} ${got.key!.slice(0, 8)}`);
  return { run: got.value, sha, dirty, memory: got.hit ? got.key!.slice(0, 8) : null };
};

const main = async (): Promise<number> => {
  mkdirSync(scratch, { recursive: true });
  const opened: Checkout[] = [];
  const close = () => {
    for (const c of opened) closeCheckout(root, c, join(scratch, "close.log"));
    opened.length = 0;
  };
  const t0 = Date.now();
  const [head, base] = await withCleanup(close, () => {
    const h = resultOf("HEAD", "head", opened);
    const b = resultOf(ref, "ref", opened);
    return [h, b] as const;
  });
  const names = [`HEAD ${head.sha.slice(0, 8)}${head.dirty ? "+zmiany" : ""}`, `${ref} ${base.sha.slice(0, 8)}`] as const;
  const diffs = reachDifferences(head.run, base.run, names);
  const m = head.run.meta;
  const scope = `${names[0]} wobec ${names[1]}; ${m.points.length} punktów, ${m.chunks.length} chunków × ${CHUNK_READERS.length} czytelników, ${m.cells} komórek × ${CELL_QUERIES.length} zapytań, świat po setup i ${m.steps} krokach, kolejność wstecz i chunk sam; ${((Date.now() - t0) / 1000).toFixed(0)} s`;
  if (base.memory) console.log(`baza: z pamięci ${base.memory}`);
  console.log(reachReport(diffs, scope));
  if (opt.out) writeFileSync(resolve(opt.out), `${JSON.stringify({ head: names[0], ref: names[1], baseFromMemory: base.memory, meta: m, differences: diffs }, null, 2)}\n`);
  rmSync(scratch, { recursive: true, force: true });
  return diffs.length === 0 ? 0 : 1;
};

try {
  process.exitCode = await main();
} catch (e) {
  console.error(`reach:equal: błąd: ${(e as Error).message}`);
  process.exitCode = 2;
}
