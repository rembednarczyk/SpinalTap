/**
 * The tests near a change, before a commit (decision of 30.11):
 *
 *   pnpm test:related [<file>...] [--list] [--depth 3] [--hub 20] [--seconds 250 | --max <n>] [-- <vitest options>]
 *
 * With no files, the change against `origin/main` and the work tree (`git diff --name-only`). Runs
 * `vitest run` with the test files within `--depth` import steps of the changed files, past no hub
 * (`graph.ts`), the far dependents of `data/far.json` and the packages' golden tests the change reaches
 * through hubs too (G-1532) and the files that name a changed file other than a source (G-1556,
 * G-1566), then the tests that watch for a domain event the change emits or redefines and the tests
 * of its listeners (G-1721), also for the events of the one source that imports a changed module (G-1744),
 * alone or with its own parts, and of the parts of a source that emits none itself (G-2037), nearest first and the quickest of the
 * equally near, up to `--seconds` of recorded time (G-2206; `--max`: a count of files instead) and every golden one (G-1533). A value imported through a package's
 * index counts as an import of the module that declares it, and a test of frozen data (a save fixture)
 * that imports a changed module runs past `--max` too (G-1854), and so do the tests of the baked tables
 * (`pnpm map:bake`) whose data the change touches, with a hint to bake them again (G-1862). The tests that read
 * a directory of the change or scan the tree (`data/readers.json`, G-1888), the guards the walk reaches and the quick tests past
 * the hubs run besides (`GATE_DEFAULTS`). `--list` only prints them. A
 * quick check: the full suite of the packages (`pnpm test:rerun`) and CI still run after it.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { BAKE_SCRIPT } from "./bake.ts";
import { GATE_DEFAULTS, SELECT_DEFAULTS, selectRelated } from "./select.ts";

// ADR-0122 P11: --help before any work.
const HELP = `Testy blisko zmiany przed commitem: pliki testów w zasięgu importów zmienionych plików (decyzja 30.11).
Użycie: pnpm test:related [<plik>...] [--list] [--depth 3] [--hub 20] [--seconds 250 | --max <n>] [-- <opcje vitest>]
Wejście: bez plików zmiana wobec origin/main i drzewa roboczego (git diff --name-only); graf importów (także plików z
  rozszerzeniem: .json, .css, .mjs; G-1559) do --depth kroków z pominięciem hubów, a nazwa importowana przez wejście
  pakietu (@seki/core, ../src) jak import modułu, który ją deklaruje (test biorący z wejścia tylko przekazane nazwy pół
  kroku dalej; G-1854); dalecy zależni z data/far.json i złote testy pakietów także przez huby; dla zmienionego pliku
  innego niż .ts pliki, które podają jego ścieżkę w napisie poza komentarzem (sama nazwa tylko w public/, data/, przy
  .glb, .ogg..., w korzeniu i we własnym pakiecie; G-1556, G-1566); dla zdarzenia domeny, które zmieniony plik emituje
  albo którego wpis w DomainEvents różni się od bazy, testy z jego nazwą w napisie i testy słuchaczy, krok za importerami
  (G-1721; zdarzenie w ponad --hub testach pominięte), także zdarzenia jedynego źródła, które importuje zmieniony moduł
  (G-1744), też wspólnie ze swoimi częściami, a za milczące źródło zdarzenia jego części (G-2037); najbliższe najpierw,
  a z równie bliskich najszybsze, do --seconds zapisanego czasu (tools/test-time/data/file-times.json; G-2206).
  Poza tym limitem: testy zmienione, złote, danych zamrożonych, które importują zmieniony moduł (G-1854), i tablic
  pnpm map:bake (ze skryptu) przy zmianie ich danych: kafla, .generated.ts lub pliku pomocnika testu (G-1862); testy,
  które czytają katalog zmiany albo całe drzewo, i strażnicy, do których graf dochodzi (data/readers.json; G-1888);
  za hubami testy do 0,3 s, razem do 30 s. --max <n> liczy pliki zamiast czasu, bez czytających katalog i tych za hubami.
Wyjście: lista wybranych testów (przy testach tablic wskazówka pnpm map:bake), potem vitest run (--list: tylko lista).
Kody: 0 testy zielone albo nic do uruchomienia, inny kod Vitest przy czerwieni.`;
if (process.argv.includes("--help")) {
  console.log(HELP);
  process.exit(0);
}

const root = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();
const argv = process.argv.slice(2);
const dash = argv.indexOf("--");
const args = dash < 0 ? argv : argv.slice(0, dash);
const vitestOptions = dash < 0 ? [] : argv.slice(dash + 1);
const option = (name: string, fallback: number): number => {
  const at = args.indexOf(name);
  if (at < 0) return fallback;
  const [, value] = args.splice(at, 2);
  return Number(value);
};
const list = args.includes("--list");
if (list) args.splice(args.indexOf("--list"), 1);
const depth = option("--depth", 3);
const hub = option("--hub", 20);
const max = option("--max", -1);
const seconds = option("--seconds", GATE_DEFAULTS.seconds!);

const git = (...a: string[]): string[] =>
  execFileSync("git", a, { cwd: root, encoding: "utf8" })
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

const changed = args.length > 0 ? args : [...git("diff", "--name-only", "origin/main...HEAD"), ...git("diff", "--name-only", "HEAD")];
const { code, assets, tests, chosen, hubs, baked } = selectRelated(root, changed, max < 0 ? { ...GATE_DEFAULTS, depth, hub, seconds } : { ...SELECT_DEFAULTS, depth, hub, max });
if (tests.length === 0) {
  console.log(`test:related: no test near the ${new Set(changed).size} changed file(s)`);
  process.exit(0);
}
console.log(`test:related: ${code.length} changed source file(s), ${assets.length} asset(s), ${tests.length} test file(s)${tests.length > chosen.length ? `, ${chosen.length} run (${max < 0 ? `the nearest and quickest up to ${seconds} s` : `the nearest ${max}`}, the golden, the frozen and the baked ones)` : ""}`);
if (hubs.length > 0) console.log(`  not walked through (hubs): ${hubs.join(", ")}`);
for (const t of chosen) console.log(`  ${t}`);
if (baked.length > 0) console.log(`zmiana danych mapy: pnpm ${BAKE_SCRIPT} (tablice testów ${baked.map((t) => t.slice(t.lastIndexOf("/") + 1)).join(", ")})`);
if (list || chosen.length === 0) process.exit(0);
const r = spawnSync("pnpm", ["exec", "vitest", "run", ...chosen, ...vitestOptions], { cwd: root, stdio: "inherit" });
process.exit(r.status ?? 1);
