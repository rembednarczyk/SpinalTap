/**
 * `pnpm car:probe <families> [--ref origin/main | --no-ref] [--quick] [--threads 2] [--work <dir>] [--out <file>]
 * [--list 20] [--no-cache]`: the car physics' probes that every fixer of G-1232, G-1235, G-1255 and G-1225 wrote anew,
 * as one command. The same probe (`car-probe.ts`) runs the cases of each family in the current checkout (`HEAD`,
 * uncommitted changes included) and in the ref (a detached worktree under `--work`, removed after), each through its
 * own Vitest on `--threads` workers; then per family a short table ref | tree and the cases that changed
 * (`compare.ts`), the whole rows in `--out`. Each tree's rows are kept per family in the shared memory of results
 * (`tools/seki-cache`, ADR-0122 P22: the key is the tree of the code, not the commit, so a docs commit on main hits it;
 * HEAD's with its uncommitted changes), `--bez-pamieci` (or `--no-cache`) works them out again; a ref's rows read back
 * print `baza: z pamięci <key>`. Against a ref the output opens with the verdict
 * over all the families (`verdict.ts`, ADR-0122 P2), REGRESJA where the tree is worse; `--out <dir>` keeps the JSON and
 * the text (`car-probe.json`, `car-probe.txt`), `--out <file.json>` the JSON alone.
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { spawnSync } from "node:child_process";
import { CODE_PATHS, type CacheSpec, cacheGet, cacheKey, cachePut, toolVersion, treeOf, workTreeOf } from "../../seki-cache/src/cache.ts";
import { type Checkout, closeCheckout, openCheckout, repoRoot, run, tail, withCleanup } from "../../shots/src/checkout.ts";
import { type ShardRows, mergeShards } from "./car-probe.ts";
import { aloneReport, compareFamily, familyReport } from "./compare.ts";
import { FAMILIES, familiesOf } from "./families/index.ts";
import type { Row } from "./family.ts";
import { outFiles, verdict, verdictReport } from "./verdict.ts";

// ADR-0122 P11: --help before any work.
const HELP = `Sondy fizyki auta (rodziny przypadków) na bieżącym drzewie i refie, z werdyktem REGRESJA (ADR-0122 P2).
Użycie: pnpm car:probe <dips|dip|ditch|hump|mirror|save|field|ledge|roof|field64|all>[,…] [--ref origin/main | --no-ref]
  [--quick] [--threads 2] [--work <dir>] [--out <dir | plik.json>] [--list 20] [--bez-pamieci]
Wejście: HEAD to bieżące drzewo ze zmianami, ref idzie do worktree w --work (usuwany); wiersze każdego drzewa
  wracają ze wspólnej pamięci wyników (tools/seki-cache, klucz: drzewo kodu), --bez-pamieci liczy od nowa.
Wyjście: werdykt wobec refu, na rodzinę tabela ref | drzewo i zmienione przypadki; --out <dir> daje
  car-probe.json i car-probe.txt, --out <plik.json> sam JSON.
Kody: 0 bez regresji, 1 regresja, 2 zły argument albo błąd sondy.`;
if (process.argv.includes("--help")) {
  console.log(HELP);
  process.exit(0);
}

const USAGE = "usage: pnpm car:probe <dips|dip|ditch|hump|mirror|save|field|ledge|roof|field64|all>[,…] [--ref origin/main | --no-ref] [--quick] [--threads 2] [--work <dir>] [--out <dir | file.json>] [--list 20] [--bez-pamieci]";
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
    "bez-pamieci": { type: "boolean" },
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
const SRC = join(root, "tools/car-probes/src");
const PROBE = join(SRC, "car-probe.ts");
/** The probe's sources (every file under `src`): rows of another version are not read back. */
const VERSION = toolVersion([SRC]);
const noCache = opt["bez-pamieci"] === true || opt["no-cache"] === true;
const cacheOf = (tree: string | null, family: string): CacheSpec => ({ tool: "car-probe", tree, version: VERSION, args: { family, quick }, off: noCache });
const cacheKeyOf = (tree: string | null, family: string): string => cacheKey(cacheOf(tree, family)).slice(0, 8);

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

/**
 * The rows of `refName`: each family from the memory (`tools/seki-cache`, keyed by the tree of the code: HEAD's with
 * its uncommitted changes), else probed in its checkout and remembered; `memory` names the families read back.
 */
const resultOf = (refName: string, tag: string, opened: Checkout[]): { rows: Record<string, Row[]>; name: string; memory: string[] } => {
  const sha = shaOf(refName);
  if (sha === null) throw new Error(`${refName}: not a commit`);
  const dirty = refName === "HEAD" && spawnSync("git", ["status", "--porcelain", "--", "packages"], { cwd: root, encoding: "utf8" }).stdout.trim() !== "";
  const name = `${refName === "HEAD" ? "HEAD" : refName} ${sha.slice(0, 8)}${dirty ? "+zmiany" : ""}`;
  const tree = refName === "HEAD" ? workTreeOf(root, CODE_PATHS) : treeOf(root, refName, CODE_PATHS);
  const rows: Record<string, Row[]> = {};
  const memory: string[] = [];
  const todo: string[] = [];
  for (const f of families) {
    const got = cacheGet<Row[]>(cacheOf(tree, f), Array.isArray);
    if (got) {
      rows[f] = got;
      memory.push(`${cacheKeyOf(tree, f)} (${f})`);
    } else todo.push(f);
  }
  if (memory.length) console.error(`car:probe: ${name}: z pamięci ${memory.join(", ")}`);
  if (todo.length === 0) return { rows, name, memory };
  const c = openCheckout(root, refName, work, `car-${tag}`, join(scratch, `${tag}-checkout.log`));
  opened.push(c);
  const got = probe(c, tag, todo);
  for (const f of todo) {
    rows[f] = got[f]!;
    cachePut(cacheOf(tree, f), got[f]);
  }
  return { rows, name, memory };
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
  if (base?.memory.length) lines.push(`baza: z pamięci ${base.memory.join(", ")}`);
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
    writeFileSync(o.json, `${JSON.stringify({ head: head.name, ref: base?.name ?? null, quick, baseFromMemory: base?.memory ?? [], verdict: verdictLines, regressions, families: report })}\n`);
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
