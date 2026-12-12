/**
 * The tests near a change, before a commit (decision of 30.11):
 *
 *   pnpm test:related [<file>...] [--list] [--depth 3] [--hub 20] [--max 40] [-- <vitest options>]
 *
 * With no files, the change against `origin/main` and the work tree (`git diff --name-only`). Runs
 * `vitest run` with the test files within `--depth` import steps of the changed files, past no hub
 * (`graph.ts`), and the far dependents of `data/far.json`, nearest first, at most `--max`. `--list`
 * only prints them. A quick check: the full suite of the packages (`pnpm test:rerun`) and CI still
 * run after it.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { farTests, importers, isTest, relatedTests, standInsOf } from "./graph.ts";

// ADR-0122 P11: --help before any work.
const HELP = `Testy blisko zmiany przed commitem: pliki testów w zasięgu importów zmienionych plików (decyzja 30.11).
Użycie: pnpm test:related [<plik>...] [--list] [--depth 3] [--hub 20] [--max 40] [-- <opcje vitest>]
Wejście: bez plików zmiana wobec origin/main i drzewa roboczego (git diff --name-only); graf importów
  do --depth kroków z pominięciem hubów, dalecy zależni z data/far.json, najbliższe najpierw, do --max.
Wyjście: lista wybranych testów, potem vitest run na nich (--list: tylko lista).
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
const max = option("--max", 40);

const git = (...a: string[]): string[] =>
  execFileSync("git", a, { cwd: root, encoding: "utf8" })
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

// A changed map tile stands for the modules that read it (ADR-0114 E1a).
const changed = [...new Set((args.length > 0 ? args : [...git("diff", "--name-only", "origin/main...HEAD"), ...git("diff", "--name-only", "HEAD")]).flatMap(standInsOf))];
const sources = new Map<string, string>();
for (const f of git("ls-files", "packages", "tools")) {
  if (!/\.tsx?$/.test(f) || f.includes("node_modules")) continue;
  sources.set(f, readFileSync(join(root, f), "utf8"));
}
const code = changed.filter((f) => sources.has(f));
if (code.length === 0) {
  console.log(`test:related: no source file among ${changed.length} changed`);
  process.exit(0);
}
const near = relatedTests(importers(sources), code, depth, hub);
const far = JSON.parse(readFileSync(join(root, "tools/test-related/data/far.json"), "utf8")) as Record<string, unknown>;
// The known far dependents rank with the direct importers: they are what the walk cannot see.
for (const t of farTests(far, code)) if (sources.has(t)) near.tests.set(t, Math.min(near.tests.get(t) ?? 1, 1));
const tests = [...near.tests].sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0])).map(([t]) => t).filter(isTest);
const chosen = tests.slice(0, max);
console.log(`test:related: ${code.length} changed source file(s), ${tests.length} test file(s)${tests.length > max ? `, the nearest ${max} run` : ""}`);
if (near.hubs.length > 0) console.log(`  not walked through (hubs): ${near.hubs.join(", ")}`);
for (const t of chosen) console.log(`  ${t}`);
if (list || chosen.length === 0) process.exit(0);
const r = spawnSync("pnpm", ["exec", "vitest", "run", ...chosen, ...vitestOptions], { cwd: root, stdio: "inherit" });
process.exit(r.status ?? 1);
