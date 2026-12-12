/**
 * The game's JS bundle by source area (ADR-0114 E0): builds `packages/app` with source maps into a
 * scratch directory (or reads a build given with `--dist`), attributes each byte of every JS file
 * to its source and sums them per area, minified and gzip.
 *
 *   node tools/bundle-size/src/size.ts [--dist <dir with assets/*.js and .map>] [--out <report.json>] [--keep]
 *
 * Without `--dist` it runs `vite build --sourcemap` into a temporary directory, removed at the end
 * unless `--keep`: a heavy task, so through `seki-heavy`. Prints one line per area and the `sim`
 * total; `--out` writes the same as JSON.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { type GroupSize, type SourceMapV3, UNMAPPED, sizeByGroup } from "./attribute.ts";
import { GROUPS, groupOfPath, isSim } from "./groups.ts";

// ADR-0122 P11: the help (`--help`, at the top of main).
const HELP = `Paczka JS gry według obszarów źródeł, zminifikowana i gzip (ADR-0114 E0).
Użycie: pnpm bundle:size [--dist <katalog z assets/*.js i .map>] [--out <raport.json>] [--keep]
Wejście: bez --dist vite build --sourcemap do katalogu tymczasowego (ciężkie, przez seki-heavy;
  --keep go zostawia); z --dist gotowy build ze źródłami map obok plików JS.
Wyjście: linia na obszar i suma sim; --out ten sam wynik jako JSON.
Kody: 0 gotowe, 1 błąd builda albo odczytu.`;

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");

const arg = (name: string): string | undefined => {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
};

export interface BundleReport {
  readonly files: { readonly file: string; readonly min: number; readonly gzip: number }[];
  readonly groups: Record<string, GroupSize>;
  readonly sim: GroupSize;
  readonly total: GroupSize;
}

/** A source of a map in `mapDir` as a path from the repository root. */
const repoPath = (root: string, mapDir: string, map: SourceMapV3, source: string): string =>
  source === UNMAPPED ? source : relative(root, resolve(mapDir, map.sourceRoot ?? "", source)).replaceAll("\\", "/");

const add = (into: Map<string, GroupSize>, from: Map<string, GroupSize>): void => {
  for (const [k, v] of from) {
    const was = into.get(k) ?? { min: 0, gzip: 0 };
    into.set(k, { min: was.min + v.min, gzip: was.gzip + v.gzip });
  }
};

/** The report of a build directory whose JS files have their `.map` next to them; sources are read from `root`. */
export const reportOf = (dist: string, root = REPO): BundleReport => {
  const assets = join(dist, "assets");
  const files: BundleReport["files"] = [];
  const groups = new Map<string, GroupSize>();
  const coarse = new Map<string, GroupSize>();
  for (const name of readdirSync(assets).filter((f) => f.endsWith(".js")).sort()) {
    const code = readFileSync(join(assets, name), "utf8");
    files.push({ file: name, min: Buffer.byteLength(code), gzip: gzipSync(code).length });
    const mapFile = join(assets, `${name}.map`);
    if (!existsSync(mapFile)) {
      add(groups, new Map([["other", files.at(-1)!]]));
      continue;
    }
    const map = JSON.parse(readFileSync(mapFile, "utf8")) as SourceMapV3;
    const groupOf = (s: string): string => groupOfPath(repoPath(root, assets, map, s));
    add(groups, sizeByGroup(code, map, groupOf));
    add(coarse, sizeByGroup(code, map, (s) => (isSim(groupOf(s)) ? "sim" : "rest")));
  }
  const sum = (list: readonly GroupSize[]): GroupSize => list.reduce((a, b) => ({ min: a.min + b.min, gzip: a.gzip + b.gzip }), { min: 0, gzip: 0 });
  return {
    files: files.sort((a, b) => b.min - a.min),
    groups: Object.fromEntries([...groups].sort((a, b) => b[1].min - a[1].min)),
    sim: coarse.get("sim") ?? { min: 0, gzip: 0 },
    total: sum(files),
  };
};

const mb = (n: number): string => `${(n / 1e6).toFixed(2)} MB`;

/** The report as lines for a terminal or a commit message. */
export const formatReport = (r: BundleReport): string[] => [
  `total JS: ${mb(r.total.min)} min / ${mb(r.total.gzip)} gzip in ${r.files.length} files (largest ${r.files[0]?.file ?? "-"} ${mb(r.files[0]?.min ?? 0)})`,
  `sim: ${mb(r.sim.min)} min / ${mb(r.sim.gzip)} gzip`,
  ...[...GROUPS.map((g) => g.name), "other"]
    .filter((g) => r.groups[g])
    .map((g) => `  ${g}: ${mb(r.groups[g]!.min)} min / ${mb(r.groups[g]!.gzip)} gzip`),
];

const main = (): void => {
  if (process.argv.includes("--help")) {
    console.log(HELP);
    process.exit(0);
  }
  let dist = arg("--dist");
  const temp = dist === undefined;
  if (temp) {
    dist = mkdtempSync(join(tmpdir(), "seki-bundle-size-"));
    execFileSync("pnpm", ["--filter", "@seki/app", "exec", "vite", "build", "--sourcemap", "--outDir", dist, "--emptyOutDir", "--logLevel", "warn"], { cwd: REPO, stdio: "inherit" });
  }
  try {
    const report = reportOf(resolve(dist!));
    for (const line of formatReport(report)) console.log(line);
    const out = arg("--out");
    if (out) writeFileSync(out, `${JSON.stringify(report, null, 2)}\n`);
  } finally {
    if (temp && !process.argv.includes("--keep")) rmSync(dist!, { recursive: true, force: true });
    else if (temp) console.log(`build kept in ${dist}`);
  }
};

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
