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
import { selectRelated } from "./select.ts";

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

const changed = args.length > 0 ? args : [...git("diff", "--name-only", "origin/main...HEAD"), ...git("diff", "--name-only", "HEAD")];
const { code, tests, chosen, hubs } = selectRelated(root, changed, { depth, hub, max });
if (code.length === 0) {
  console.log(`test:related: no source file among ${new Set(changed).size} changed`);
  process.exit(0);
}
console.log(`test:related: ${code.length} changed source file(s), ${tests.length} test file(s)${tests.length > max ? `, the nearest ${max} run` : ""}`);
if (hubs.length > 0) console.log(`  not walked through (hubs): ${hubs.join(", ")}`);
for (const t of chosen) console.log(`  ${t}`);
if (list || chosen.length === 0) process.exit(0);
const r = spawnSync("pnpm", ["exec", "vitest", "run", ...chosen, ...vitestOptions], { cwd: root, stdio: "inherit" });
process.exit(r.status ?? 1);
