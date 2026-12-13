/**
 * `pnpm mutate <plik-mutacji.json> [--out <dir>] [--only a,b] [--ref HEAD] [--no-baseline] [--timeout 900] [--no-lock]`
 * (ADR-0122 P3): every mutation of the file on a fresh copy of the commit in its own git worktree,
 * its tests run there, the copy removed; first one run of all the tests without a mutation (the
 * baseline: a test that already fails proves nothing). Prints a table of fails/passes against what
 * the file expected, writes `mutate.json`, `mutate.txt` and the runs' logs to `--out` (default
 * `reports/mutate`). A mutation without `testy` (its own or the file's) runs the tests related to
 * its file (`tools/test-related`). When the baseline or the first mutation gives no test result
 * (no report, no test, a test file that does not load), the run stops there with exit 2 and the
 * reason (ADR-0122 P21). Exit 0 when every row agrees, 1 when one does not, 2 on a wrong call,
 * file or such a stop.
 * The caller's checkout is never written; its uncommitted changes are not in the copies.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { MUTATE_USAGE, parseMutateArgs, type MutateArgs } from "./args.ts";
import { directories, specProblems, withCopies, writeResult } from "./cli.ts";
import { dirtyIn, repoRoot, shaOf, underLock } from "./copies.ts";
import { agrees, mutationTable, resultText } from "./outcome.ts";
import { runMutations } from "./runs.ts";
import { parseSpec, type Spec } from "./spec.ts";

// ADR-0122 P11: --help before any work.
const HELP = `Mutacje z listy, każda na czystej kopii commita we własnym worktree, i ich testy (ADR-0122 P3).
Użycie: pnpm mutate <plik-mutacji.json> [--out <katalog>] [--only <nazwa,…>] [--ref HEAD] [--no-baseline] [--timeout 900] [--no-lock]
Wejście: {"opis", "testy", "mutacje": [{"nazwa", "plik", "tekst", "zamiana", "testy", "oczekiwanie": "pada|przechodzi"}]}
  (docs/agenci-kroki/dowod.md); mutacja bez testy bierze testy powiązane z plikiem (tools/test-related);
  liczy commit --ref, niezatwierdzone zmiany nie wchodzą do kopii.
Wyjście: najpierw przebieg bez mutacji (baza), potem tabela pada/przechodzi wobec oczekiwania;
  mutate.json, mutate.txt i logi w --out (domyślnie reports/mutate). Checkout wołającego nietknięty.
Kody: 0 każdy wiersz zgodny, 1 wiersz niezgodny, 2 zły argument, plik mutacji albo baza lub pierwsza mutacja
  bez wyniku testów (przerwanie z powodem).`;
if (process.argv.includes("--help")) {
  console.log(HELP);
  process.exit(0);
}

const fail = (lines: readonly string[]): void => {
  console.error(lines.join("\n"));
  process.exitCode = 2;
};

const readSpec = (path: string, only: readonly string[]): Spec | string[] => {
  let json: unknown;
  try {
    json = JSON.parse(readFileSync(path, "utf8"));
  } catch (e) {
    return [`${path}: ${(e as Error).message}`];
  }
  const r = parseSpec(json);
  if ("errors" in r) return r.errors.map((e) => `${path}: ${e}`);
  if (only.length === 0) return r.spec;
  const unknown = only.filter((n) => !r.spec.mutations.some((m) => m.name === n));
  if (unknown.length > 0) return [`--only: brak mutacji ${unknown.join(", ")}`];
  return { ...r.spec, mutations: r.spec.mutations.filter((m) => only.includes(m.name)) };
};

const mutate = async (a: MutateArgs, root: string): Promise<void> => {
  const spec = readSpec(a.spec, a.only);
  if (Array.isArray(spec)) return fail(spec);
  const sha = shaOf(root, a.ref);
  const problems = specProblems(root, sha, spec);
  if (problems.length > 0) return fail(["mutate: plik nie pasuje do commitu, nic nie uruchomione:", ...problems]);
  const t0 = Date.now();
  const { out, work } = directories(root, a.out, "mutate");
  const head = `mutate: ${a.spec}, ${a.ref} ${sha.slice(0, 8)}, mutacje: ${spec.mutations.length}${spec.description ? `; ${spec.description}` : ""}`;
  console.log(`${head}\nlogi i raporty: ${out}`);
  const dirty = dirtyIn(root, [...new Set(spec.mutations.flatMap((m) => [m.file, ...m.tests]))]);
  if (dirty.length > 0) console.log(`uwaga: niezatwierdzone zmiany poza kopiami (liczy commit ${sha.slice(0, 8)}): ${dirty.join(", ")}`);
  const r = await withCopies({ root, sha, out, work, timeoutS: a.timeoutS }, (ports) =>
    runMutations(spec, ports, {
      baseline: a.baseline,
      onRow: (row, i) => {
        const related = spec.mutations[i]!.tests.length === 0 ? `, testy powiązane: ${row.tests.length}` : "";
        console.log(`${i + 1}/${spec.mutations.length} ${row.name}: ${resultText(row.outcome)} (oczekiwano ${row.expected}), ${row.seconds} s${related}`);
      },
    }),
  );
  const stop = r.stopped ? [`PRZERWANE: ${r.stopped}; pozostałe mutacje nie ruszyły (popraw plik mutacji, ścieżki testów albo konfigurację)`] : [];
  const base = r.baseline ? `baza (bez mutacji): ${resultText(r.baseline)} (pliki: ${r.baseline.files}, testy: ${r.baseline.tests})` : "baza: pominięta (--no-baseline)";
  const lines = [head, base, ...stop, ...mutationTable(r.rows), `czas: ${Math.round((Date.now() - t0) / 1000)} s`];
  writeResult(out, "mutate", { spec: a.spec, ref: a.ref, sha, baseline: r.baseline, rows: r.rows, stopped: r.stopped }, lines);
  console.log(lines.slice(1).join("\n"));
  process.exitCode = r.stopped ? 2 : r.rows.every(agrees) ? 0 : 1;
};

const main = async (): Promise<void> => {
  const argv = process.argv.slice(2);
  let a: MutateArgs;
  try {
    a = parseMutateArgs(argv);
  } catch (e) {
    return fail([(e as Error).message, MUTATE_USAGE]);
  }
  const locked = underLock(fileURLToPath(import.meta.url), argv, a.noLock);
  if (locked !== null) {
    process.exitCode = locked;
    return;
  }
  await mutate(a, repoRoot());
};

await main();
