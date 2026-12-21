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
 * `--auto-progi` (decision 20.12, `auto.ts`) adds two mutations of each numeric constant of the
 * change (×0,5 and ×3, `pada` expected) after the file's own; the file is then optional, `--lista`
 * only prints the candidates and their tests (no lock, no copy).
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { MUTATE_USAGE, parseMutateArgs, type MutateArgs } from "./args.ts";
import { autoMutations, autoPlan, planLines, thresholdLines, type AutoPlan } from "./auto.ts";
import { directories, specProblems, withCopies, writeResult } from "./cli.ts";
import { dirtyIn, repoRoot, shaOf, underLock } from "./copies.ts";
import { agrees, mutationTable, resultText } from "./outcome.ts";
import { runMutations } from "./runs.ts";
import { parseSpec, type Spec } from "./spec.ts";
import { relatedOf } from "./users.ts";

// ADR-0122 P11: --help before any work.
const HELP = `Mutacje z listy, każda na czystej kopii commita we własnym worktree, i ich testy (ADR-0122 P3).
Użycie: pnpm mutate <plik-mutacji.json> [--out <katalog>] [--only <nazwa,…>] [--ref HEAD] [--no-baseline] [--timeout 900] [--no-lock]
  pnpm mutate [<plik-mutacji.json>] --auto-progi [--base origin/main] [--testy <ścieżki…>] [--lista] [--max 20] […]
  --auto-progi: dokłada stałe liczbowe NAZWA = liczba z plików .ts diffu --base...--ref (bez testów), zmienione
  albo użyte w zmienionej linii, każdą ×0,5 i ×3 z oczekiwaniem pada (bez tych z pliku); testy: --testy, testy pliku
  albo powiązane z plikiem stałej i z plikami, które ją importują po nazwie; --lista tylko je wypisuje z testami.
Wejście: {"opis", "testy", "mutacje": [{"nazwa", "plik", "tekst", "zamiana", "testy", "oczekiwanie": "pada|przechodzi"}]}
  (docs/agenci-kroki/dowod.md); mutacja bez testy bierze testy powiązane z plikiem (tools/test-related);
  liczy commit --ref, niezatwierdzone zmiany nie wchodzą do kopii.
Wyjście: najpierw przebieg bez mutacji (baza), potem tabela pada/przechodzi wobec oczekiwania;
  mutate.json, mutate.txt i logi w --out (domyślnie reports/mutate). Checkout wołającego nietknięty.
  Automatyczna mutacja, która przechodzi: „próg NAZWA (plik) bez testu z jednej strony: ×0,5|×3”.
Kody: 0 każdy wiersz zgodny (także brak kandydatów i --lista), 1 wiersz niezgodny, 2 zły argument, plik mutacji albo baza lub pierwsza mutacja
  bez wyniku testów (przerwanie z powodem).`;
if (process.argv.includes("--help")) {
  console.log(HELP);
  process.exit(0);
}

const fail = (lines: readonly string[]): void => {
  console.error(lines.join("\n"));
  process.exitCode = 2;
};

const readSpec = (path: string | null): Spec | string[] => {
  if (path === null) return { description: "", mutations: [] };
  let json: unknown;
  try {
    json = JSON.parse(readFileSync(path, "utf8"));
  } catch (e) {
    return [`${path}: ${(e as Error).message}`];
  }
  const r = parseSpec(json);
  return "errors" in r ? r.errors.map((e) => `${path}: ${e}`) : r.spec;
};

const onlyOf = (spec: Spec, only: readonly string[]): Spec | string[] => {
  if (only.length === 0) return spec;
  const unknown = only.filter((n) => !spec.mutations.some((m) => m.name === n));
  if (unknown.length > 0) return [`--only: brak mutacji ${unknown.join(", ")}`];
  return { ...spec, mutations: spec.mutations.filter((m) => only.includes(m.name)) };
};

/**
 * `--lista`: the tests each candidate's mutations would run, the given ones or the related ones with
 * those of its users by name (G-1814), chosen in the caller's checkout, not in a copy of the commit.
 */
const testLines = (root: string, sha: string, plan: AutoPlan, given: readonly string[]): string[] => {
  if (plan.run.length === 0) return [];
  if (given.length > 0) return [`testy mutacji automatycznych (podane): ${given.join(", ")}`];
  const head = shaOf(root, "HEAD") === sha ? "" : `; uwaga: z drzewa roboczego, nie z ${sha.slice(0, 8)}`;
  return [
    `testy powiązane kandydatów (jak w kopii commitu${head}):`,
    ...plan.run.map((c) => {
      const r = relatedOf(root, [c.file], [{ file: c.file, name: c.name }]);
      const users = r.users.length > 0 ? `, użycia po nazwie: ${r.users.join(", ")}` : "";
      return `- ${c.name}: ${r.tests.length}${users}; ${r.tests.join(", ")}`;
    }),
  ];
};

/** The file's mutations with the automatic ones (`--auto-progi`) after them, and what was found; null: `--lista` printed. */
const withAuto = (a: MutateArgs, root: string, sha: string, spec: Spec): { spec: Spec; lines: string[] } | null => {
  if (!a.auto) return { spec, lines: [] };
  const plan = autoPlan(root, a.auto, sha, spec.mutations);
  const lines = planLines(plan);
  const tests = a.auto.tests.length > 0 ? a.auto.tests : (spec.tests ?? []);
  if (a.auto.list) {
    console.log([...lines, ...testLines(root, sha, plan, tests)].join("\n"));
    return null;
  }
  return { spec: { ...spec, mutations: [...spec.mutations, ...autoMutations(plan.run, tests, spec.mutations.map((m) => m.name))] }, lines };
};

const mutate = async (a: MutateArgs, root: string): Promise<void> => {
  const read = readSpec(a.spec);
  if (Array.isArray(read)) return fail(read);
  const sha = shaOf(root, a.ref);
  const made = withAuto(a, root, sha, read);
  if (!made) return;
  const spec = onlyOf(made.spec, a.only);
  if (Array.isArray(spec)) return fail(spec);
  if (spec.mutations.length === 0) {
    console.log([...made.lines, "mutate: brak mutacji do uruchomienia (żadna stała liczbowa w zmianie)"].join("\n"));
    return;
  }
  const problems = specProblems(root, sha, spec);
  if (problems.length > 0) return fail(["mutate: plik nie pasuje do commitu, nic nie uruchomione:", ...problems]);
  const t0 = Date.now();
  const { out, work } = directories(root, a.out, "mutate");
  const head = `mutate: ${a.spec ?? "--auto-progi"}, ${a.ref} ${sha.slice(0, 8)}, mutacje: ${spec.mutations.length}${spec.description ? `; ${spec.description}` : ""}`;
  console.log([head, ...made.lines, `logi i raporty: ${out}`].join("\n"));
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
  const lines = [head, ...made.lines, base, ...stop, ...mutationTable(r.rows), ...thresholdLines(r.rows), `czas: ${Math.round((Date.now() - t0) / 1000)} s`];
  writeResult(out, "mutate", { spec: a.spec, ref: a.ref, sha, baseline: r.baseline, rows: r.rows, stopped: r.stopped }, lines);
  console.log(lines.slice(1 + made.lines.length).join("\n"));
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
  // `--lista` runs no test: no slot of the lock.
  const locked = a.auto?.list ? null : underLock(fileURLToPath(import.meta.url), argv, a.noLock);
  if (locked !== null) {
    process.exitCode = locked;
    return;
  }
  await mutate(a, repoRoot());
};

await main();
