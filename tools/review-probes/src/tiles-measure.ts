/**
 * `pnpm tiles:measure [--points START,QUAY,x:z] [--ref <ref>] [--steps 60] [--work <dir>] [--out <file.json>]`: what a
 * start at each point holds of Lublin's map tiles and what it costs (ADR-0115), the "before and after" each step of the
 * chain measured with probes written anew (decision of 12.12). The probe (`tiles-probe.ts`) runs in Vitest inside the
 * current checkout (`HEAD`, uncommitted changes included) and, with `--ref`, inside a detached worktree of the ref under
 * `--work` (removed after), as `reach:equal` does. Prints a short table (`tiles-report.ts`), the tree's values or
 * `ref→HEAD`, and the notes; the full data (tile ids, the first ghost reads, times) goes to `--out`. Exit 1 when the
 * tree reads a tile it does not hold (a ghost) or its session fails, 2 on the probe's error.
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { type Checkout, closeCheckout, openCheckout, repoRoot, run, tail, withCleanup } from "../../shots/src/checkout.ts";
import { DEFAULT_POINTS, parsePoints } from "./reach-probe.ts";
import type { TilesProbeOptions, TilesRun } from "./tiles-probe.ts";
import { tilesReport } from "./tiles-report.ts";

// ADR-0122 P11: --help before any work.
const HELP = `Co start w każdym punkcie trzyma z kafli mapy Lublina i ile to kosztuje (ADR-0115), drzewo albo ref→HEAD.
Użycie: pnpm tiles:measure [--points START,QUAY,x:z] [--ref <ref>] [--steps 60] [--work <dir>] [--out <plik.json>]
Wejście: sonda tiles-probe.ts w Vitest na bieżącym drzewie, z --ref także w worktree refu w --work (usuwany).
Wyjście: krótka tabela i uwagi; pełne dane (id kafli, pierwsze odczyty duchów, czasy) do --out.
Kody: 0 gotowe, 1 odczyt kafla, którego drzewo nie trzyma (duch), albo błąd sesji, 2 błąd sondy albo argumentu.`;
if (process.argv.includes("--help")) {
  console.log(HELP);
  process.exit(0);
}

const USAGE = "usage: pnpm tiles:measure [--points START,QUAY,x:z] [--ref <ref>] [--steps 60] [--work <dir>] [--out <file.json>]";
const { values: opt, positionals } = parseArgs({
  allowPositionals: true,
  options: { points: { type: "string" }, ref: { type: "string" }, steps: { type: "string" }, work: { type: "string" }, out: { type: "string" } },
});
if (positionals.length > 0) {
  console.error(USAGE);
  process.exit(2);
}
const points = opt.points ? parsePoints(opt.points) : DEFAULT_POINTS;
const steps = Number(opt.steps ?? 60);
if (!Number.isInteger(steps) || steps < 0) throw new Error(`--steps ${opt.steps}: a whole number`);
const root = repoRoot();
const work = resolve(opt.work ?? process.env.TILES_WORK ?? join(tmpdir(), "tiles-measure-work"));
const scratch = join(work, `tiles-measure-${process.pid}`);
const out = resolve(opt.out ?? join(work, "tiles-measure.json"));
const PROBE = join(root, "tools/review-probes/src/tiles-probe.ts");

/** Runs the probe in the checkout `c` through its own Vitest; its result. */
const probe = (c: Checkout, tag: string): TilesRun => {
  const json = join(scratch, `${tag}.json`);
  const log = join(scratch, `${tag}.log`);
  const options: TilesProbeOptions = { root: c.dir, out: json, points, steps };
  const test = join(scratch, `${tag}.probe.test.mjs`);
  writeFileSync(test, `import { runTilesProbe } from ${JSON.stringify(PROBE)};\ntest("tiles:measure ${tag}", async () => { await runTilesProbe(${JSON.stringify(options)}, () => vi.resetModules()); });\n`);
  const config = join(scratch, `${tag}.vitest.config.mjs`);
  const setup = join(c.dir, "tools/osm-import/src/tiles-install.ts");
  writeFileSync(
    config,
    `export default ${JSON.stringify({ root: c.dir, server: { fs: { allow: ["/"] } }, test: { include: [test], setupFiles: existsSync(setup) ? [setup] : [], environment: "node", globals: true, testTimeout: 3_600_000, hookTimeout: 600_000, pool: "forks" } })};\n`,
  );
  const t0 = Date.now();
  const code = run("pnpm", ["exec", "vitest", "run", "--config", config], { cwd: c.dir, log, env: { ...process.env, VITEST_MAX_WORKERS: "1" } });
  if (code !== 0 || !existsSync(json)) throw new Error(`the probe of ${c.ref} (${c.dir}) exited ${code}; log ${log}:\n${tail(log, 30)}`);
  console.error(`tiles:measure: ${c.sha.startsWith(c.ref) ? "" : `${c.ref} `}${c.sha.slice(0, 8)}${c.dirty ? "+zmiany" : ""} w ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  return JSON.parse(readFileSync(json, "utf8")) as TilesRun;
};

const main = async (): Promise<number> => {
  mkdirSync(scratch, { recursive: true });
  const opened: Checkout[] = [];
  const close = () => {
    for (const c of opened) closeCheckout(root, c, join(scratch, "close.log"));
    opened.length = 0;
  };
  const t0 = Date.now();
  const measured = await withCleanup(close, () =>
    (opt.ref ? ["HEAD", opt.ref] : ["HEAD"]).map((r, i) => {
      const c = openCheckout(root, r, work, `tiles-${i ? "ref" : "head"}`, join(scratch, `${i ? "ref" : "head"}-checkout.log`));
      opened.push(c);
      const sha = c.sha.slice(0, 8);
      const name = r === "HEAD" ? `HEAD ${sha}${c.dirty ? "+zmiany" : ""}` : c.sha.startsWith(r) ? sha : `${r} ${sha}`;
      return { name, run: probe(c, i ? "ref" : "head") };
    }),
  );
  const [head, ref] = measured;
  console.log(tilesReport(head!.run, head!.name, ref, Math.round((Date.now() - t0) / 1000)));
  writeFileSync(out, `${JSON.stringify({ head: head!.name, ref: ref?.name ?? null, runs: Object.fromEntries(measured.map((m) => [m.name, m.run])) }, null, 1)}\n`);
  console.log(`dane: ${out}`);
  rmSync(scratch, { recursive: true, force: true });
  // The tree read a tile it does not hold, or its session failed: as the session tests' ghosts, a failure.
  return head!.run.points.some((p) => p.ghosts.count > 0 || p.session.error) ? 1 : 0;
};

try {
  process.exitCode = await main();
} catch (e) {
  console.error(`tiles:measure: błąd: ${(e as Error).message}`);
  process.exitCode = 2;
}
