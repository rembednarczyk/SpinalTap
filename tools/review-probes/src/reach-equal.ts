/**
 * `pnpm reach:equal <ref> [--points START,QUAY,2300:100] [--steps 900] [--cell 7.3] [--work <dir>] [--out <file>] [--no-cache]`:
 * whether the game per chunk is the ref's to the bit (the review of an ADR-0115 step by the verifier and the curator,
 * decision of 12.12, instead of a probe written anew each time). The same probe (`reach-probe.ts`) reads the current
 * checkout (`HEAD`, uncommitted changes included) and the ref (a detached worktree under `--work`, removed after), each
 * in Vitest inside the checkout; the results are compared reader by reader (`reach-diff.ts`), and each with itself in
 * the other order and with the chunk alone. Prints `reach:equal: równe (…)`, or the differences (where, reader, the
 * first differing element), exit 1. A committed ref's (and a clean HEAD's) result is kept in `<work>/cache` for the
 * next run with the same probe and options, as `shots:compare` keeps its shots.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { spawnSync } from "node:child_process";
import { type Checkout, closeCheckout, openCheckout, repoRoot, run, tail, withCleanup } from "../../shots/src/checkout.ts";
import { pruneShotsCache } from "../../shots/src/shots-cache.ts";
import { reachDifferences, reachReport } from "./reach-diff.ts";
import { CELL_QUERIES, CHUNK_READERS, DEFAULT_POINTS, type ProbeOptions, type ProbeRun, parsePoints } from "./reach-probe.ts";

// ADR-0122 P11: --help before any work.
const HELP = `Czy gra per chunk jest bit w bit taka jak w refie (przegląd kroku ADR-0115): ta sama sonda na HEAD i refie.
Użycie: pnpm reach:equal <ref> [--points START,QUAY,x:z] [--steps 900] [--cell 7.3] [--work <dir>] [--out <plik>] [--no-cache]
Wejście: HEAD to bieżące drzewo ze zmianami, ref idzie do worktree w --work (usuwany); wynik refu
  z commita (i czystego HEAD) wraca z <work>/cache.
Wyjście: „reach:equal: równe (…)” albo różnice (gdzie, czytnik, pierwszy różny element); JSON do --out.
Kody: 0 równe, 1 różnice, 2 zły argument albo błąd sondy.`;
if (process.argv.includes("--help")) {
  console.log(HELP);
  process.exit(0);
}

const USAGE = "usage: pnpm reach:equal <ref> [--points START,QUAY,x:z] [--steps 900] [--cell 7.3] [--work <dir>] [--out <file>] [--no-cache]";
const { values: opt, positionals } = parseArgs({
  allowPositionals: true,
  options: { points: { type: "string" }, steps: { type: "string" }, cell: { type: "string" }, work: { type: "string" }, out: { type: "string" }, "no-cache": { type: "boolean" } },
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
const cacheDir = join(work, "cache", "reach-equal");
const PROBE = join(root, "tools/review-probes/src/reach-probe.ts");

/** The key of a committed tree's result: its commit, the probe's sources and the options. */
const cacheKey = (sha: string): string => {
  const h = createHash("sha1");
  for (const f of ["reach-probe.ts", "reach-equal.ts"]) h.update(readFileSync(join(root, "tools/review-probes/src", f))).update("\0");
  h.update(JSON.stringify({ points, steps, cell }));
  return `${sha.slice(0, 12)}-${h.digest("hex").slice(0, 12)}.json`;
};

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

/** The result of `refName`: from the cache, else probed in its checkout (a committed tree's kept in the cache). */
const resultOf = (refName: string, tag: string, opened: Checkout[]): { run: ProbeRun; sha: string; dirty: boolean } => {
  const clean = refName !== "HEAD" || spawnSync("git", ["status", "--porcelain", "--", "packages"], { cwd: root, encoding: "utf8" }).stdout.trim() === "";
  const sha = shaOf(refName);
  if (sha === null) throw new Error(`${refName}: not a commit`);
  const cached = clean ? join(cacheDir, cacheKey(sha)) : null;
  if (cached && !opt["no-cache"] && existsSync(cached)) {
    console.error(`reach:equal: ${refName} ${sha.slice(0, 8)} z pamięci ${cached}`);
    return { run: JSON.parse(readFileSync(cached, "utf8")) as ProbeRun, sha, dirty: false };
  }
  const c = openCheckout(root, refName, work, `reach-${tag}`, join(scratch, `${tag}-checkout.log`));
  opened.push(c);
  const result = probe(c, tag);
  if (cached) {
    mkdirSync(cacheDir, { recursive: true });
    writeFileSync(cached, JSON.stringify(result));
    pruneShotsCache(cacheDir);
  }
  return { run: result, sha: c.sha, dirty: c.dirty };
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
  console.log(reachReport(diffs, scope));
  if (opt.out) writeFileSync(resolve(opt.out), `${JSON.stringify({ head: names[0], ref: names[1], meta: m, differences: diffs }, null, 2)}\n`);
  rmSync(scratch, { recursive: true, force: true });
  return diffs.length === 0 ? 0 : 1;
};

try {
  process.exitCode = await main();
} catch (e) {
  console.error(`reach:equal: błąd: ${(e as Error).message}`);
  process.exitCode = 2;
}
