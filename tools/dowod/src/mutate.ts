/**
 * `pnpm mutate <plik-mutacji.json> [--out <dir>] [--only a,b] [--ref HEAD] [--no-baseline] [--timeout 900] [--no-lock] [--ci [--maszyny 8]] [--po <mutate.json…>]`
 * (ADR-0122 P3): every mutation of the file on a clean copy of the commit in its own git worktree,
 * its tests run there up to the first failure, the copy put back; first one run of all the tests without a mutation (the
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
 * only prints the candidates and their tests (no lock, no copy). `--auto-linie` (28.12, `logic.ts`)
 * adds mutations of the changed lines' logic: conditions, calls, arguments, comparisons, arithmetic.
 */
import { fileURLToPath } from "node:url";
import { MUTATE_USAGE, parseMutateArgs, type MutateArgs } from "./args.ts";
import { thresholdLines } from "./auto.ts";
import { runOnCi } from "./ci.ts";
import { directories, specProblems, withCopies, writeResult } from "./cli.ts";
import { dirtyIn, repoRoot, shaOf, underLock } from "./copies.ts";
import { agrees, mutationTable, resultText, type MutationRow, type Outcome } from "./outcome.ts";
import { workOf, type Work } from "./plan.ts";
import { runMutations } from "./runs.ts";
import { survivorLines } from "./logic.ts";
import { inOrder } from "./since.ts";
import type { Spec } from "./spec.ts";

/** The longest wait for GitHub: a machine's own limit is 45 min, plus a queue behind other runs. */
const CI_LIMIT_S = 4500;

// ADR-0122 P11: --help before any work.
const HELP = `Mutacje z listy, każda na czystej kopii commita we własnym worktree, i ich testy (ADR-0122 P3).
Użycie: pnpm mutate <plik-mutacji.json> [--ci [--maszyny 8]] [--po <mutate.json,…>] [--out <katalog>] [--only <nazwa,…>] [--ref HEAD]
  [--no-baseline] [--timeout 900] [--no-lock] [--czesc k/n] [--auto-progi] [--auto-linie] [--base origin/main] [--testy <ścieżki…>] [--lista] [--max <n>]
  --ci: liczą maszyny GitHuba, a nie ta (26.12); tak puszczasz każdą listę dłuższą niż kilka mutacji, w tle, bez kolejki seki-heavy.
  --po: mutacja zgodna w podanym wyniku nie rusza drugi raz, gdy ona, jej plik i testy są takie same („z <sha>” zamiast czasu).
  --auto-progi: dokłada stałe NAZWA = liczba z diffu --base...--ref, zmienione albo użyte w zmienionej linii, ×0,5 i ×3 („pada”);
    --max domyślnie 20 stałych.
  --auto-linie: dokłada mutacje logiki zmienionych linii („pada”): człon warunku prawda/fałsz, wywołanie usunięte, argument liczbowy na 0
    i logiczny zanegowany, granica < i <=, === i !==, zanegowany wynik, + i -, * i /; najwyżej 2 na linię, --max domyślnie 40, najpierw
    podłączenia. Pomija to, co odrzuca kontrola typów, teksty i logowanie. Linii shadera (GLSL) nie mutuje i wypisuje ich liczbę.
  Z --auto-… plik mutacji jest zbędny, oba idą też razem i z --ci oraz --po, a --lista tylko wypisuje mutacje i ich testy.
Wejście: {"opis", "testy", "mutacje": [{"nazwa", "plik", "tekst", "zamiana", "testy", "oczekiwanie": "pada|przechodzi"}]}
  (docs/agenci-kroki/dowod.md); bez testy: testy powiązane z plikiem; liczy commit --ref, niezatwierdzone zmiany nie wchodzą.
Wyjście: przebieg bez mutacji (baza), potem tabela pada/przechodzi wobec oczekiwania; mutate.json, mutate.txt i logi w --out
  (domyślnie reports/mutate). Automatyczna, która przechodzi: „próg NAZWA (plik) bez testu z jednej strony: ×0,5|×3”
  albo „plik:linia <było> → <jest> przeżywa”.
Kody: 0 każdy wiersz zgodny (także brak kandydatów i --lista), 1 wiersz niezgodny, 2 zły argument, plik mutacji albo baza lub pierwsza
  mutacja bez wyniku testów (przerwanie z powodem).`;
if (process.argv.includes("--help")) {
  console.log(HELP);
  process.exit(0);
}

const fail = (lines: readonly string[]): void => {
  console.error(lines.join("\n"));
  process.exitCode = 2;
};

/** The rows of this machine's runs, or of GitHub's (`--ci`), with the line that says how they went. */
const runNow = async (a: MutateArgs, root: string, sha: string, spec: Spec, dirs: { out: string; work: string }): Promise<{ rows: MutationRow[]; baseline: Outcome | null; stopped: string | null; how: string }> => {
  if (a.ci) {
    const r = await runOnCi(spec, { root, sha, out: dirs.out, machines: a.ci.machines, limitS: CI_LIMIT_S, say: (l) => console.log(l) });
    return { ...r, baseline: null, how: `baza: na każdej maszynie osobno; przebieg ${r.url}` };
  }
  const r = await withCopies({ root, sha, out: dirs.out, work: dirs.work, timeoutS: a.timeoutS }, (ports) =>
    runMutations(spec, ports, {
      baseline: a.baseline,
      onRow: (row, i) => {
        const related = spec.mutations[i]!.tests.length === 0 ? `, testy powiązane: ${row.tests.length}` : "";
        console.log(`${i + 1}/${spec.mutations.length} ${row.name}: ${resultText(row.outcome)} (oczekiwano ${row.expected}), ${row.seconds} s${related}`);
      },
    }),
  );
  return { ...r, how: r.baseline ? `baza (bez mutacji): ${resultText(r.baseline)} (pliki: ${r.baseline.files}, testy: ${r.baseline.tests})` : "baza: pominięta (--no-baseline)" };
};

const mutate = async (a: MutateArgs, root: string): Promise<void> => {
  const sha = shaOf(root, a.ref);
  const work = workOf(a, root, sha);
  if (work === null) return;
  if (Array.isArray(work)) return fail(work as string[]);
  const { whole, now, kept, lines: made } = work as Work;
  if (whole.mutations.length === 0) {
    console.log([...made, "mutate: brak mutacji do uruchomienia (nic do mutowania w zmianie)"].join("\n"));
    return;
  }
  const problems = specProblems(root, sha, now);
  if (problems.length > 0) return fail(["mutate: plik nie pasuje do commitu, nic nie uruchomione:", ...problems]);
  const t0 = Date.now();
  const dirs = directories(root, a.out, "mutate");
  const head = `mutate: ${a.spec ?? [a.auto ? "--auto-progi" : "", a.lines ? "--auto-linie" : ""].filter(Boolean).join(" ")}, ${a.ref} ${sha.slice(0, 8)}, mutacje: ${whole.mutations.length}${whole.description ? `; ${whole.description}` : ""}`;
  console.log([head, ...made, `logi i raporty: ${dirs.out}`].join("\n"));
  const dirty = dirtyIn(root, [...new Set(now.mutations.flatMap((m) => [m.file, ...m.tests]))]);
  if (dirty.length > 0) console.log(`uwaga: niezatwierdzone zmiany poza kopiami (liczy commit ${sha.slice(0, 8)}): ${dirty.join(", ")}`);
  const r = now.mutations.length > 0 ? await runNow(a, root, sha, now, dirs) : { rows: [], baseline: null, stopped: null, how: "baza: niepotrzebna (nic nowego)" };
  const rows = inOrder(whole, r.rows, kept);
  const stop = r.stopped ? [`PRZERWANE: ${r.stopped}; pozostałe mutacje nie ruszyły (popraw plik mutacji, ścieżki testów albo konfigurację)`] : [];
  const lines = [head, ...made, r.how, ...stop, ...mutationTable(rows), ...thresholdLines(rows), ...survivorLines(rows, whole.mutations), `czas: ${Math.round((Date.now() - t0) / 1000)} s`];
  writeResult(dirs.out, "mutate", { spec: a.spec, ref: a.ref, sha, baseline: r.baseline, rows, stopped: r.stopped }, lines);
  console.log(lines.slice(1 + made.length).join("\n"));
  process.exitCode = r.stopped ? 2 : rows.every(agrees) ? 0 : 1;
};

const main = async (): Promise<void> => {
  const argv = process.argv.slice(2);
  let a: MutateArgs;
  try {
    a = parseMutateArgs(argv);
  } catch (e) {
    return fail([(e as Error).message, MUTATE_USAGE]);
  }
  // `--lista` runs no test here, nor does `--ci`: no slot of the lock.
  const locked = (a.auto ?? a.lines)?.list || a.ci ? null : underLock(fileURLToPath(import.meta.url), argv, a.noLock);
  if (locked !== null) {
    process.exitCode = locked;
    return;
  }
  await mutate(a, repoRoot());
};

await main();
