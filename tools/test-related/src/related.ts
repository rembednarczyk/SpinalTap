/**
 * The tests near a change, before a commit (decision of 30.11):
 *
 *   pnpm test:related [<file>...] [--own] [--list] [--depth 3] [--hub 20] [--seconds 250 | --max <n>] [-- <vitest options>]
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
 * the hubs run besides (`GATE_DEFAULTS`). `--own` takes the changed tests and up to 60 s of those that import or read a
 * changed file themselves (`OWN_DEFAULTS`; `pnpm gates` by default, decision of 31.12). `--list` only prints them. A
 * quick check: the full suite of the packages (`pnpm test:rerun`) and CI still run after it.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { BAKE_SCRIPT } from "./bake.ts";
import { GATE_DEFAULTS, OWN_DEFAULTS, SELECT_DEFAULTS, selectRelated } from "./select.ts";

// ADR-0122 P11: --help before any work.
const HELP = `Testy blisko zmiany przed commitem: pliki testów w zasięgu importów zmienionych plików (decyzja 30.11).
Użycie: pnpm test:related [<plik>...] [--own] [--list] [--depth 3] [--hub 20] [--seconds 250 | --max <n>] [-- <opcje vitest>]
Wejście: bez plików zmiana wobec origin/main i drzewa roboczego; graf importów do --depth kroków, bez przejścia przez huby,
  także pliki z rozszerzeniem (.json, .css, .mjs) i nazwy brane przez wejście pakietu (@seki/core; G-1559, G-1854);
  testy, które podają w napisie ścieżkę zmienionego pliku innego niż .ts (sama nazwa tylko w public/, data/, przy .glb,
  .ogg..., w korzeniu i we własnym pakiecie; G-1556, G-1566); testy i słuchacze zdarzeń domeny, które emituje zmieniony
  plik, jego jedyny użytkownik albo jego części (G-1721, G-1744, G-2037; zdarzenie w ponad --hub testach pominięte).
  Najbliższe najpierw (dalecy z data/far.json jak bezpośredni), z równie bliskich najszybsze, do --seconds zapisanego czasu (test-time/data/file-times.json; G-2206).
  Poza limitem: testy zmienione, złote, danych zamrożonych (G-1854), tablic pnpm map:bake przy zmianie ich danych (G-1862),
  czytające katalog zmiany i strażnicy (test-related/data/readers.json; G-1888) i za hubami testy do 0,3 s.
  --max <n> liczy pliki zamiast czasu, bez testów czytających katalog i tych za hubami.
  --own: tylko testy zmienione i te, które same importują albo czytają zmieniony plik, do 60 s (tak puszcza je pnpm gates; resztę liczy CI).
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
const own = args.includes("--own");
if (own) args.splice(args.indexOf("--own"), 1);
const defaults = own ? OWN_DEFAULTS : GATE_DEFAULTS;
const depth = option("--depth", defaults.depth);
const hub = option("--hub", 20);
const max = option("--max", -1);
const seconds = option("--seconds", defaults.seconds!);

const git = (...a: string[]): string[] =>
  execFileSync("git", a, { cwd: root, encoding: "utf8" })
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

const changed = args.length > 0 ? args : [...git("diff", "--name-only", "origin/main...HEAD"), ...git("diff", "--name-only", "HEAD")];
const timed = max < 0;
const { code, assets, tests, chosen, hubs, baked } = selectRelated(root, changed, timed ? { ...defaults, depth, hub, seconds } : { ...SELECT_DEFAULTS, depth, hub, max });
if (tests.length === 0) {
  console.log(`test:related: no test near the ${new Set(changed).size} changed file(s)`);
  process.exit(0);
}
const lines = [`test:related: ${code.length} changed source file(s), ${assets.length} asset(s), ${tests.length} test file(s)${tests.length > chosen.length ? `, ${chosen.length} run (${timed ? `the nearest and quickest up to ${seconds} s` : `the nearest ${max}`}, the golden, the frozen and the baked ones)` : ""}`];
if (hubs.length > 0) lines.push(`  not walked through (hubs): ${hubs.join(", ")}`);
lines.push(...chosen.map((t) => `  ${t}`));
if (baked.length > 0) lines.push(`zmiana danych mapy: pnpm ${BAKE_SCRIPT} (tablice testów ${baked.map((t) => t.slice(t.lastIndexOf("/") + 1)).join(", ")})`);
// In one piece and without `process.exit` after it: a list of some 360 lines, line by line, filled the pipe of a reader
// that was slow, and the exit dropped the rest of it (GitHub, 29.12).
console.log(lines.join("\n"));
if (!list && chosen.length > 0) process.exitCode = spawnSync("pnpm", ["exec", "vitest", "run", ...chosen, ...vitestOptions], { cwd: root, stdio: "inherit" }).status ?? 1;
