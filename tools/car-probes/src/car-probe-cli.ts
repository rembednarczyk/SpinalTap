/**
 * `pnpm car:probe <families> [--ref origin/main | --no-ref] [--quick] [--threads 2] [--work <dir>] [--out <file>]
 * [--list 20] [--no-cache]`: the car physics' probes that every fixer of G-1232, G-1235, G-1255 and G-1225 wrote anew,
 * as one command. The same probe (`car-probe.ts`) runs the cases of each family in the current checkout (`HEAD`,
 * uncommitted changes included) and in the ref (a detached worktree under `--work`, removed after), each through its
 * own Vitest on `--threads` workers; then per family a short table ref | tree and the cases that changed
 * (`compare.ts`), the whole rows in `--out`. A committed tree's rows (the ref's, a clean HEAD's) are kept in
 * `<work>/cache/car-probe` per family, as `reach:equal` keeps its runs. Against a ref the output opens with the verdict
 * over all the families (`verdict.ts`, ADR-0122 P2), REGRESJA where the tree is worse; `--out <dir>` keeps the JSON and
 * the text (`car-probe.json`, `car-probe.txt`), `--out <file.json>` the JSON alone.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { spawnSync } from "node:child_process";
import { type Checkout, closeCheckout, openCheckout, repoRoot, run, tail, withCleanup } from "../../shots/src/checkout.ts";
import { pruneShotsCache } from "../../shots/src/shots-cache.ts";
import { type ShardRows, mergeShards } from "./car-probe.ts";
import { aloneReport, compareFamily, familyReport } from "./compare.ts";
import { FAMILIES, familiesOf } from "./families/index.ts";
import type { Row } from "./family.ts";
import { outFiles, verdict, verdictReport } from "./verdict.ts";

// ADR-0122 P11: --help before any work.
const HELP = `Sondy fizyki auta (rodziny przypadków) na bieżącym drzewie i refie, z werdyktem REGRESJA (ADR-0122 P2).
Użycie: pnpm car:probe <dips|dip|ditch|hump|mirror|save|field|ledge|field64|all>[,…] [--ref origin/main | --no-ref]
  [--quick] [--threads 2] [--work <dir>] [--out <dir | plik.json>] [--list 20] [--no-cache]
Wejście: HEAD to bieżące drzewo ze zmianami, ref idzie do worktree w --work (usuwany); wiersze drzewa
  z commita wracają z <work>/cache/car-probe.
Wyjście: werdykt wobec refu, na rodzinę tabela ref | drzewo i zmienione przypadki; --out <dir> daje
  car-probe.json i car-probe.txt, --out <plik.json> sam JSON.
Kody: 0 bez regresji, 1 regresja, 2 zły argument albo błąd sondy.`;
if (process.argv.includes("--help")) {
  console.log(HELP);
  process.exit(0);
}

const USAGE = "usage: pnpm car:probe <dips|dip|ditch|hump|mirror|save|field|ledge|field64|all>[,…] [--ref origin/main | --no-ref] [--quick] [--threads 2] [--work <dir>] [--out <dir | file.json>] [--list 20] [--no-cache]";
const { values: opt, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    ref: { type: "string" },
    "no-ref": { type: "boolean" },
    quick: { type: "boolean" },
    threads: { type: "string" },
    work: { type: "string" },
    out: { type: "string" },
    list: { type: "string" },
    "no-cache": { type: "boolean" },
  },
});
if (positionals.length > 1) {
  console.error(USAGE);
  process.exit(2);
}
const families = familiesOf(positionals[0] ?? "all");
const ref = opt["no-ref"] ? null : (opt.ref ?? "origin/main");
const quick = opt.quick === true;
const threads = Number(opt.threads ?? 2);
const limit = Number(opt.list ?? 20);
if (!Number.isInteger(threads) || threads < 1 || !Number.isInteger(limit) || limit < 0) throw new Error(`--threads ${opt.threads} or --list ${opt.list}: whole numbers`);
const root = repoRoot();
const work = resolve(opt.work ?? process.env.CAR_PROBE_WORK ?? join(tmpdir(), "car-probe-work"));
const scratch = join(work, `car-probe-${process.pid}`);
const cacheDir = join(work, "cache", "car-probe");
const SRC = join(root, "tools/car-probes/src");
const PROBE = join(SRC, "car-probe.ts");

/** A hash of the probe's sources (every file under `src`): a cached run of other sources is not used. */
const sourcesHash = (): string => {
  const h = createHash("sha1");
  const walk = (dir: string): void => {
    for (const e of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const p = join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else h.update(e.name).update(readFileSync(p)).update("\0");
    }
  };
  walk(SRC);
  return h.digest("hex").slice(0, 12);
};
const SOURCES = sourcesHash();
const cacheFile = (sha: string, family: string): string => join(cacheDir, `${sha.slice(0, 12)}-${family}${quick ? "-quick" : ""}-${SOURCES}.json`);

/** Runs the families in checkout `c` through its own Vitest, one test file a shard; their rows. */
const probe = (c: Checkout, tag: string, names: readonly string[]): Record<string, Row[]> => {
  const shards = Array.from({ length: threads }, (_, i) => i);
  const files = shards.map((i) => {
    const out = join(scratch, `${tag}-${i}.json`);
    const options = { root: c.dir, families: names, quick, shard: i, shards: threads, out };
    const test = join(scratch, `${tag}-${i}.probe.test.mjs`);
    writeFileSync(test, `import { runCarProbe } from ${JSON.stringify(PROBE)};\ntest("car:probe ${tag} ${i}", async () => { await runCarProbe(${JSON.stringify(options)}); });\n`);
    return { test, out };
  });
  const config = join(scratch, `${tag}.vitest.config.mjs`);
  const setup = join(c.dir, "tools/osm-import/src/tiles-install.ts");
  const test = { include: files.map((f) => f.test), setupFiles: existsSync(setup) ? [setup] : [], environment: "node", globals: true, testTimeout: 7_200_000, pool: "forks" };
  writeFileSync(config, `export default ${JSON.stringify({ root: c.dir, server: { fs: { allow: ["/"] } }, test })};\n`);
  const log = join(scratch, `${tag}.log`);
  const t0 = Date.now();
  const code = run("pnpm", ["exec", "vitest", "run", "--config", config], { cwd: c.dir, log, env: { ...process.env, VITEST_MAX_WORKERS: String(threads) } });
  if (code !== 0 || files.some((f) => !existsSync(f.out))) throw new Error(`the probe of ${c.ref} (${c.dir}) exited ${code}; log ${log}:\n${tail(log, 30)}`);
  console.error(`car:probe: ${c.ref} ${c.sha.slice(0, 8)}${c.dirty ? "+zmiany" : ""}: ${names.join(",")} w ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  return mergeShards(files.map((f) => JSON.parse(readFileSync(f.out, "utf8")) as ShardRows), names, quick);
};

const shaOf = (refName: string): string | null => {
  const r = spawnSync("git", ["rev-parse", "--verify", "--quiet", `${refName}^{commit}`], { cwd: root, encoding: "utf8" });
  return r.status === 0 ? r.stdout.trim() : null;
};

/** The rows of `refName`: each family from the cache, else probed in its checkout (a committed tree's cached). */
const resultOf = (refName: string, tag: string, opened: Checkout[]): { rows: Record<string, Row[]>; name: string } => {
  const sha = shaOf(refName);
  if (sha === null) throw new Error(`${refName}: not a commit`);
  const dirty = refName === "HEAD" && spawnSync("git", ["status", "--porcelain", "--", "packages"], { cwd: root, encoding: "utf8" }).stdout.trim() !== "";
  const name = `${refName === "HEAD" ? "HEAD" : refName} ${sha.slice(0, 8)}${dirty ? "+zmiany" : ""}`;
  const rows: Record<string, Row[]> = {};
  const todo: string[] = [];
  for (const f of families) {
    const file = cacheFile(sha, f);
    if (!dirty && !opt["no-cache"] && existsSync(file)) rows[f] = JSON.parse(readFileSync(file, "utf8")) as Row[];
    else todo.push(f);
  }
  if (todo.length < families.length) console.error(`car:probe: ${name}: ${families.filter((f) => !todo.includes(f)).join(",")} z pamięci ${cacheDir}`);
  if (todo.length === 0) return { rows, name };
  const c = openCheckout(root, refName, work, `car-${tag}`, join(scratch, `${tag}-checkout.log`));
  opened.push(c);
  const got = probe(c, tag, todo);
  for (const f of todo) {
    rows[f] = got[f]!;
    if (dirty) continue;
    mkdirSync(cacheDir, { recursive: true });
    writeFileSync(cacheFile(sha, f), JSON.stringify(got[f]));
  }
  pruneShotsCache(cacheDir, 40);
  return { rows, name };
};

const main = async (): Promise<number> => {
  mkdirSync(scratch, { recursive: true });
  const opened: Checkout[] = [];
  const close = () => {
    for (const c of opened) closeCheckout(root, c, join(scratch, "close.log"));
    opened.length = 0;
  };
  const t0 = Date.now();
  const [head, base] = await withCleanup(close, () => [resultOf("HEAD", "head", opened), ref ? resultOf(ref, "ref", opened) : null] as const);
  const secs = ((Date.now() - t0) / 1000).toFixed(0);
  const lines = [`car:probe: ${base ? `${head.name} wobec ${base.name}` : head.name}; ${families.join(",")}${quick ? " (--quick)" : ""}, ${threads} wątki, ${secs} s`];
  const report: Record<string, unknown> = {};
  const verdictLines = base ? verdict(families, FAMILIES, base.rows, head.rows) : [];
  if (base) lines.push(...verdictReport(verdictLines, [base.name.split(" ")[0]!, "HEAD"]));
  for (const f of families) {
    if (!base) {
      lines.push(...aloneReport(f, FAMILIES[f]!, head.rows[f]!, head.name));
      report[f] = { head: head.rows[f] };
      continue;
    }
    const c = compareFamily(FAMILIES[f]!, base.rows[f]!, head.rows[f]!);
    lines.push(...familyReport(f, c, [base.name.split(" ")[0]!, "HEAD"], limit));
    report[f] = { ...c, ref: base.rows[f], head: head.rows[f] };
  }
  const text = lines.join("\n");
  console.log(text);
  if (opt.out) {
    const o = outFiles(resolve(opt.out));
    if (o.dir) mkdirSync(o.dir, { recursive: true });
    const regressions = verdictLines.filter((l) => l.flag === "REGRESJA");
    writeFileSync(o.json, `${JSON.stringify({ head: head.name, ref: base?.name ?? null, quick, verdict: verdictLines, regressions, families: report })}\n`);
    if (o.table) writeFileSync(o.table, `${text}\n`);
    console.error(`car:probe: wynik w ${o.dir ?? o.json}`);
  }
  rmSync(scratch, { recursive: true, force: true });
  return 0;
};

try {
  process.exitCode = await main();
} catch (e) {
  console.error(`car:probe: błąd: ${(e as Error).message}`);
  process.exitCode = 2;
}
