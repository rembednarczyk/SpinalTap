/**
 * `pnpm dowod <test…> --files <ścieżki…> [--base origin/main] [--ref HEAD] [--out <dir>] [--timeout 900] [--no-lock]`
 * (ADR-0122 P4): the tests on a fresh copy of the commit (with the change), then in the same copy
 * with `--files` as the base has them (without the change; a file the base has not is removed).
 * Prints both runs and the verdict, „dowód: pada bez zmiany, przechodzi z nią” or why not; writes
 * `dowod.json`, `dowod.txt` and the runs' logs to `--out` (default `reports/dowod`). Exit 0 with
 * the proof, 1 without it, 2 on a wrong call. The caller's checkout is never written.
 */
import { fileURLToPath } from "node:url";
import { DOWOD_USAGE, parseDowodArgs, type DowodArgs } from "./args.ts";
import { directories, missingAt, withCopies, writeResult } from "./cli.ts";
import { dirtyIn, git, repoRoot, shaOf, underLock } from "./copies.ts";
import { proofLines } from "./outcome.ts";
import { runProof } from "./runs.ts";

// ADR-0122 P11: --help before any work.
const HELP = `Dowód testu: testy na kopii commita ze zmianą, potem z plikami --files z bazy, werdykt (ADR-0122 P4).
Użycie: pnpm dowod <test…> --files <ścieżki…> [--base origin/main] [--ref HEAD] [--out <katalog>] [--timeout 900] [--no-lock]
Wejście: testy i pliki zmiany z commita --ref; plik, którego baza nie ma, znika w przebiegu bez zmiany.
Wyjście: oba przebiegi i werdykt „dowód: pada bez zmiany, przechodzi z nią” albo dlaczego nie;
  dowod.json, dowod.txt i logi w --out (domyślnie reports/dowod). Checkout wołającego nietknięty.
Kody: 0 dowód jest, 1 dowodu nie ma, 2 zły argument (brak testu w commicie, --files bez różnicy).`;
if (process.argv.includes("--help")) {
  console.log(HELP);
  process.exit(0);
}

const fail = (lines: readonly string[]): void => {
  console.error(lines.join("\n"));
  process.exitCode = 2;
};

const dowod = async (a: DowodArgs, root: string): Promise<void> => {
  const sha = shaOf(root, a.ref);
  const base = shaOf(root, a.base);
  const missing = missingAt(root, sha, a.tests);
  if (missing.length > 0) return fail([`dowod: brak testu w ${sha.slice(0, 8)}: ${missing.join(", ")}`]);
  const same = a.files.filter((f) => git(root, "diff", "--name-only", base, sha, "--", f) === "");
  if (same.length === a.files.length) return fail([`dowod: --files nie różnią się między ${a.base} a ${a.ref}: ${same.join(", ")}`]);
  const t0 = Date.now();
  const { out, work } = directories(root, a.out, "dowod");
  const head = `dowod: ${a.tests.join(" ")}; ${a.ref} ${sha.slice(0, 8)}, bez zmiany pliki (${a.files.length}) z ${a.base} ${base.slice(0, 8)}`;
  console.log(`${head}\nlogi i raporty: ${out}`);
  if (same.length > 0) console.log(`uwaga: bez różnicy wobec bazy: ${same.join(", ")}`);
  const dirty = dirtyIn(root, [...a.files, ...a.tests]);
  if (dirty.length > 0) console.log(`uwaga: niezatwierdzone zmiany poza kopią (liczy commit ${sha.slice(0, 8)}): ${dirty.join(", ")}`);
  const r = await withCopies({ root, sha, base, out, work, timeoutS: a.timeoutS }, (ports) => runProof(a.tests, a.files, ports));
  const lines = [head, ...proofLines(r.head, r.base, r.proof), `czas: ${Math.round((Date.now() - t0) / 1000)} s`];
  writeResult(out, "dowod", { tests: a.tests, files: a.files, ref: a.ref, sha, baseRef: a.base, baseSha: base, head: r.head, withoutChange: r.base, proof: r.proof }, lines);
  console.log(lines.slice(1).join("\n"));
  process.exitCode = r.proof.ok ? 0 : 1;
};

const main = async (): Promise<void> => {
  const argv = process.argv.slice(2);
  let a: DowodArgs;
  try {
    a = parseDowodArgs(argv);
  } catch (e) {
    return fail([(e as Error).message, DOWOD_USAGE]);
  }
  const locked = underLock(fileURLToPath(import.meta.url), argv, a.noLock);
  if (locked !== null) {
    process.exitCode = locked;
    return;
  }
  await dowod(a, repoRoot());
};

await main();
