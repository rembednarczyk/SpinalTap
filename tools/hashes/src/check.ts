/**
 * `pnpm hashes:check [--write [--bare]] [--out FILE] [--bez-pamieci]`: after merging main into a branch, the
 * expected values of the golden tests worked out again (the ground cut's `CUT_BEFORE`,
 * `map-ground-golden`, `determinism`, `determinism-cars`). Each test file runs once as a copy beside it with every
 * `expect` soft (`values.ts`), so one run shows every assertion that fails; the tests themselves
 * are not changed. For each failure: the numbers in it (cuts, meshes, vertices) the same or not,
 * and the new hash. `--write` puts the new hashes in the test files only where the numbers are the
 * same (`--bare` also where the assertion has no numbers), refuses the rest with the difference, and runs the tests again. The
 * determinism and ground hashes are never written (`BY_HAND`, decision of 16.11, ADR-0088): each
 * is laid on a test floor of its own and changes only with a rule, by hand (`vitest -u`). Exit 0 when nothing fails (after the writing), 1 otherwise.
 * The rows of a code tree checked before (the checkout with its uncommitted files, `tools/seki-cache`, ADR-0122 P22)
 * come from the memory of results, marked `[baza: z pamięci <key>]` on the first line; `--bez-pamieci` runs the tests.
 * To run the tests it takes a slot of the machine's heavy-task lock itself (`seki-heavy`, when there is one); rows from the memory need none.
 */
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { spawnSync } from "node:child_process";
import { parseArgs } from "node:util";
import { fileURLToPath } from "node:url";
import { CODE_PATHS, cacheGet, hitLine, rememberAsync, toolVersion, workTreeOf } from "../../seki-cache/src/cache.ts";
import { repoRoot, withCleanup } from "../../shots/src/checkout.ts";
import type { Failure, RunReport } from "./reporter.ts";
import { type Comparison, compare, refusalOf, rewriteHash, softCopy } from "./values.ts";

// ADR-0122 P11: --help before any work.
const HELP = `Oczekiwane wartości złotych testów przeliczone po scaleniu main (CUT_BEFORE, map-ground-golden, determinism, determinism-cars).
Użycie: pnpm hashes:check [--write [--bare]] [--out PLIK] [--bez-pamieci]
Wejście: pliki złotych testów, każdy uruchomiony raz jako kopia z miękkimi expect (testy bez zmian); drzewo kodu
  sprawdzone wcześniej wraca z pamięci (tools/seki-cache, „[baza: z pamięci …]”), --bez-pamieci uruchamia testy.
Wyjście: na porażkę liczby (cięcia, siatki, wierzchołki) te same albo nie i nowy hash; --write wpisuje
  hash tylko przy tych samych liczbach (--bare także bez liczb); determinism i grunt nigdy (ręcznie).
Kody: 0 nic nie pada (po zapisie), 1 inaczej.`;
if (process.argv.includes("--help")) {
  console.log(HELP);
  process.exit(0);
}

export const GOLDEN = [
  "packages/engine/test/ground-cut.test.ts",
  "packages/engine/test/map-ground-golden.test.ts",
  "packages/sim/test/determinism.test.ts",
  "packages/sim/test/determinism-cars.test.ts",
] as const;
const COPY = ".hashes-check.test.ts";

const { values: opt } = parseArgs({ options: { write: { type: "boolean" }, bare: { type: "boolean" }, out: { type: "string" }, "bez-pamieci": { type: "boolean" } } });
const root = repoRoot();
const copyOf = (file: string) => file.replace(/\.test\.ts$/, COPY);

/** Runs `files` (repo paths) with the reporter; its report. */
const runTests = (files: readonly string[]): RunReport => {
  const report = join(tmpdir(), `hashes-check-${process.pid}.json`);
  rmSync(report, { force: true });
  const r = spawnSync("pnpm", ["exec", "vitest", "run", ...files, "--reporter=./tools/hashes/src/reporter.ts"], { cwd: root, env: { ...process.env, HASHES_REPORT: report }, stdio: ["ignore", "inherit", "inherit"] });
  if (!existsSync(report)) throw new Error(`vitest exited ${r.status} without a report`);
  const out = JSON.parse(readFileSync(report, "utf8")) as RunReport;
  rmSync(report, { force: true });
  return out;
};

interface Row {
  readonly file: string;
  readonly test: string;
  readonly line: number | null;
  readonly message: string;
  readonly comparison: Comparison | null;
  written?: boolean;
  refused?: string;
}

const rowOf = (f: Failure): Row => ({
  file: relative(root, f.file).replace(COPY, ".test.ts"),
  test: f.test,
  line: f.line,
  message: f.message.split("\n")[0]!,
  comparison: f.expected !== null && f.actual !== null ? compare(f.expected, f.actual) : null,
});

const VERDICT_PL = { "same-numbers": "liczby bez zmian", bare: "bez liczb w teście", "numbers-changed": "LICZBY ZMIENIONE", "not-a-hash": "nie skrót" } as const;

const rowText = (r: Row): string => {
  const c = r.comparison;
  const where = `${r.file}:${r.line ?? "?"}`;
  if (!c) return `${where} ${r.test}: ${r.message}`;
  const all = Object.entries(c.numbers);
  const shown = all.length > 3 ? all.filter(([, v]) => v.expected !== v.actual) : all;
  const nums = shown.map(([k, v]) => `${k || "liczba"} ${v.expected}${v.expected === v.actual ? "" : ` -> ${v.actual}`}`);
  if (shown.length < all.length) nums.push(`${all.length - shown.length} liczb bez zmian`);
  const hashes = c.hashes.map((h) => `${h.path || "skrót"} ${h.old} -> ${h.new}`);
  const done = r.written ? " [zapisano]" : r.refused ? ` [odmowa: ${r.refused}]` : "";
  return `${where} ${VERDICT_PL[c.verdict]}: ${[...nums, ...hashes].join(", ") || r.message}${c.otherChanged.length ? `; inne: ${c.otherChanged.join(", ")}` : ""}${done}`;
};

/** Writes the rows' new hashes where allowed; the reason a row is refused, on it. */
const write = (rows: readonly Row[]): void => {
  const blocked = new Set(rows.filter((r) => !r.comparison || r.comparison.verdict === "not-a-hash").map((r) => r.file));
  for (const r of rows) {
    const c = r.comparison;
    if (!c || c.verdict === "not-a-hash") continue;
    const refusal = refusalOf(r.file, c, opt.bare === true);
    if (refusal) r.refused = refusal;
    else if (blocked.has(r.file)) r.refused = "w pliku pada asercja, która nie jest skrótem";
    if (r.refused) continue;
    let src = readFileSync(join(root, r.file), "utf8");
    for (const h of c.hashes) {
      const next = rewriteHash(src, r.line, h);
      if (next === null) {
        r.refused = `${h.old} niejednoznaczny w pliku`;
        break;
      }
      src = next;
    }
    if (r.refused) continue;
    writeFileSync(join(root, r.file), src);
    r.written = true;
  }
};

/** The golden tests' failures in the checkout as it is: one soft run of the copies. */
const checkRows = async (): Promise<Row[]> => {
  const copies = GOLDEN.map(copyOf);
  return await withCleanup(
    () => copies.forEach((c) => rmSync(join(root, c), { force: true })),
    () => {
      GOLDEN.forEach((f, i) => writeFileSync(join(root, copies[i]!), softCopy(readFileSync(join(root, f), "utf8"))));
      const report = runTests(copies);
      for (const e of report.errors) console.error(`błąd: ${e}`);
      const missing = copies.filter((c) => !report.files.some((f) => relative(root, f.file) === c));
      if (missing.length || report.errors.length) throw new Error(`no result for ${missing.join(", ") || "the run"}; see the errors above`);
      return report.failures.map(rowOf);
    },
  );
};

const HEAVY_BIN = "/home/user/bin/seki-heavy";

/**
 * This run again in a slot of the machine's lock of heavy tasks (`seki-heavy`) when it is to run
 * the tests and holds no slot; its exit code, or null: run here (a slot held already, or a machine
 * without the lock, e.g. CI). A tree from the memory needs no slot, so `pnpm gates` no longer waits
 * for one to read it (measurement 19.12: 139 s of the gate's 153 s waited for a slot).
 */
const underLock = (): number | null => {
  if (process.env.SEKI_HEAVY_SLOT || !existsSync(HEAVY_BIN)) return null;
  const r = spawnSync(HEAVY_BIN, [process.execPath, fileURLToPath(import.meta.url), ...process.argv.slice(2)], { stdio: "inherit" });
  return r.status ?? 1;
};

const main = async (): Promise<number> => {
  // The same code tree checked before (a gate run again, a branch with no code of its own): its rows from the memory.
  const tree = workTreeOf(root, [...CODE_PATHS, "tools/test-time"]);
  const cache = { tool: "hashes-check", tree, version: toolVersion([join(root, "tools/hashes/src")]), args: GOLDEN, off: opt["bez-pamieci"] === true };
  // `--write` may run the tests again after writing: always in a slot.
  if (opt.write || cacheGet(cache, Array.isArray) === undefined) {
    const locked = underLock();
    if (locked !== null) return locked;
  }
  const got = await rememberAsync(cache, checkRows, Array.isArray);
  const rows = got.value;
  if (opt.write) write(rows);
  const lines = rows.map(rowText);
  const memory = got.hit ? ` [${hitLine(got.key!)}]` : "";
  console.log([`hashes:check: ${rows.length ? `${rows.length} asercji pada` : "wszystkie skróty zgodne"} (${GOLDEN.join(", ")})${memory}`, ...lines].join("\n"));
  let after: RunReport | null = null;
  if (rows.some((r) => r.written)) {
    after = runTests([...new Set(rows.filter((r) => r.written).map((r) => r.file))]);
    console.log(`po zapisie, w zapisanych plikach: ${after.failures.length ? `${after.failures.length} asercji nadal pada` : "testy przechodzą"}`);
  }
  if (opt.out) writeFileSync(opt.out, `${JSON.stringify({ rows, after: after?.failures.map(rowOf) ?? null }, null, 2)}\n`);
  return rows.length === 0 || (after !== null && after.failures.length === 0 && rows.every((r) => r.written)) ? 0 : 1;
};

process.exitCode = await main();
