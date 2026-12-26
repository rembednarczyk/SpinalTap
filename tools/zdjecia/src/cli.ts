import { existsSync, mkdirSync, readFileSync, cpSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { git, repoRoot, shaOf } from "../../dowod/src/copies.ts";
import { MACHINES_DEFAULT, MACHINES_MAX, pack, partOf, runRemote } from "../../dowod/src/remote.ts";
import { picturesOf, runUnits, tableOf, type Dists, type Row, type Version } from "./run.ts";
import { frameNames, parsePlan, planJson, spread, unitsOf, type Unit } from "./spec.ts";

const HELP = `Zdjęcia gry z listy: z kamer wizji, z własnych kamer, przed i po zmianie, na maszynach GitHuba albo na tej (ADR-0143, decyzja 26.12).
Użycie: pnpm zdjecia <lista.json> --ci [--ref HEAD] [--przed <ref>] [--maszyny 8] [--out <katalog>]
  pnpm zdjecia <lista.json> --dist po=<zbudowana gra> [--dist przed=<zbudowana gra>] [--czesc k/n] [--out <katalog>]
  --ci: grę budują i fotografują maszyny GitHuba, a nie ta; puszczaj w tle, bez kolejki seki-heavy. Build tego samego commitu jest pamiętany.
  --przed: te same kadry z drugiego commitu, każda para na tej samej maszynie, z odpowiedzią „co do piksela” albo „różne”.
Wejście: {"wspolne": {"parametry": "weather=rain&look=full", "godzina": 22}, "zdjecia": [{"kadry": ["mega", "prog"]}, {"nazwa", "kadr":
  {"oko", "cel", "fov", "przes", "seki"}, "rozmiar", "seria": {"klatki", "krok"}}], "skrypty": [{"nazwa", "plik"}]} (docs/agenci-kroki/zdjecia.md);
  kadry po nazwie: ${frameNames().join(", ")}; liczy commit --ref, niezatwierdzone zmiany nie wchodzą.
Wyjście: <out>/po/<nazwa>.png, <out>/przed/<nazwa>.png, <out>/skrypty/<nazwa>/, tabela, zdjecia.json i zdjecia.txt (domyślnie reports/zdjecia).
Kody: 0 wszystkie zdjęcia są, 1 któregoś brakuje, 2 zły argument albo lista.`;

/** Long enough for a queue behind other runs, a build and the photos. */
const CI_LIMIT_S = 4500;
/** A machine's fixed cost (checkout, browser, the game's start) is worth at least one start of the game. */
const machinesFor = (units: number, wanted: number): number => Math.max(1, Math.min(units, wanted));

interface Args {
  readonly plan: string;
  readonly ci: boolean;
  readonly machines: number;
  readonly ref: string;
  readonly before: string | null;
  readonly dists: Dists;
  readonly part: { readonly k: number; readonly n: number } | null;
  readonly out: string;
}

export const parseZdjeciaArgs = (argv: readonly string[]): Args => {
  const { values: v, positionals } = parseArgs({
    args: [...argv],
    allowPositionals: true,
    options: { ci: { type: "boolean", default: false }, maszyny: { type: "string" }, ref: { type: "string" }, przed: { type: "string" }, dist: { type: "string", multiple: true, default: [] }, czesc: { type: "string" }, out: { type: "string", default: "reports/zdjecia" } },
  });
  if (positionals.length !== 1) throw new Error("podaj jeden plik z listą zdjęć");
  const dists = new Map<Version, string>();
  for (const d of v.dist) {
    const [name, ...path] = d.split("=");
    if ((name !== "po" && name !== "przed") || !path.join("=")) throw new Error(`--dist: po=<katalog> albo przed=<katalog>, a nie ${d}`);
    dists.set(name, resolve(path.join("=")));
  }
  if (v.ci && (dists.size > 0 || v.czesc !== undefined)) throw new Error("--dist i --czesc: nie z --ci");
  if (!v.ci && (v.ref !== undefined || v.przed !== undefined || v.maszyny !== undefined)) throw new Error("--ref, --przed i --maszyny: tylko z --ci");
  if (!v.ci && !dists.has("po")) throw new Error("podaj --ci albo --dist po=<zbudowana gra>");
  const machines = Number(v.maszyny ?? MACHINES_DEFAULT);
  if (!Number.isInteger(machines) || machines < 1 || machines > MACHINES_MAX) throw new Error(`--maszyny: liczba całkowita od 1 do ${MACHINES_MAX}`);
  const m = v.czesc === undefined ? null : /^(\d+)\/(\d+)$/.exec(v.czesc);
  const part = m ? { k: Number(m[1]), n: Number(m[2]) } : null;
  if (v.czesc !== undefined && (!part || part.k < 1 || part.k > part.n)) throw new Error("--czesc: k/n, 1 ≤ k ≤ n");
  return { plan: positionals[0]!, ci: v.ci, machines, ref: v.ref ?? "HEAD", before: v.przed ?? null, dists, part, out: resolve(v.out) };
};

/** The rows of the parts in the list's order; a photo of a machine that broke is missing by name, never left out. */
export const joinRows = (units: readonly Unit[], parts: readonly (readonly Row[] | null)[], versions: readonly Version[]): Row[] =>
  units.flatMap((u, i) => {
    const part = parts[i % parts.length] ?? null;
    const wanted: [string, Row["version"]][] = u.kind === "script" ? [[u.script.name, "skrypt"]] : versions.flatMap((v) => u.photos.flatMap(picturesOf).map((p): [string, Row["version"]] => [p.name, v]));
    return wanted.map(([name, version]) => part?.find((r) => r.name === name && r.version === version) ?? { name, version, file: null, seconds: 0, hash: null, error: `maszyna ${(i % parts.length) + 1}/${parts.length} bez tego zdjęcia (zob. przebieg)` });
  });

const onCi = async (a: Args, units: readonly Unit[], plan: unknown): Promise<{ rows: Row[]; note: string }> => {
  const root = repoRoot();
  const sha = shaOf(root, a.ref);
  const before = a.before === null ? null : shaOf(root, a.before);
  const dirty = git(root, "status", "--porcelain", "--untracked-files=no").trim();
  if (dirty) console.log(`uwaga: niezatwierdzone zmiany nie wchodzą, liczy commit ${sha.slice(0, 8)}`);
  const shas = before === null || before === sha ? [sha] : [sha, before];
  const r = await runRemote({ root, shas, workflow: "zdjecia.yml", title: "Zdjęcia", inputs: { sha, przed: before ?? "", budowy: JSON.stringify(shas), lista: pack(plan) }, parts: machinesFor(units.length, a.machines), artifact: "zdjecia", out: a.out, limitS: CI_LIMIT_S, say: (l) => console.log(l) });
  const parts = r.parts.map((dir): Row[] | null => {
    if (!dir) return null;
    const path = join(dir, "zdjecia.json");
    const rows = existsSync(path) ? (JSON.parse(readFileSync(path, "utf8")) as { rows: Row[] }).rows : null;
    for (const d of ["po", "przed", "skrypty"]) if (existsSync(join(dir, d))) cpSync(join(dir, d), join(a.out, d), { recursive: true });
    rmSync(dir, { recursive: true, force: true });
    return rows;
  });
  return { rows: joinRows(units, parts, before === null ? ["po"] : ["po", "przed"]), note: `po ${sha.slice(0, 8)}${before ? `, przed ${before.slice(0, 8)}` : ""}; ${r.url}` };
};

const main = async (): Promise<void> => {
  let a: Args;
  let units: Unit[];
  let plan: unknown;
  try {
    a = parseZdjeciaArgs(process.argv.slice(2));
    const read = parsePlan(JSON.parse(readFileSync(a.plan, "utf8")), dirname(resolve(a.plan)));
    const parsed = a.ci ? spread(read, a.machines) : read;
    plan = planJson(parsed);
    units = unitsOf(parsed);
    for (const d of a.dists.values()) if (!existsSync(join(d, "index.html"))) throw new Error(`--dist: brak zbudowanej gry w ${d}`);
  } catch (e) {
    console.error(`zdjecia: ${(e as Error).message}\n${HELP.split("\n").slice(1, 3).join("\n")}`);
    process.exitCode = 2;
    return;
  }
  mkdirSync(a.out, { recursive: true });
  const from = Date.now();
  const { rows, note } = a.ci ? await onCi(a, units, plan) : { rows: await runUnits(a.part ? partOf(units, a.part.k, a.part.n) : units, a.dists, a.out, (l) => console.log(l)), note: [...a.dists].map(([v, d]) => `${v} ${d}`).join(", ") };
  const lines = [note, ...tableOf(rows), `czas: ${Math.round((Date.now() - from) / 1000)} s`];
  writeFileSync(join(a.out, "zdjecia.json"), `${JSON.stringify({ note, rows }, null, 1)}\n`);
  writeFileSync(join(a.out, "zdjecia.txt"), `${lines.join("\n")}\n`);
  console.log(lines.join("\n"));
  process.exitCode = rows.some((r) => r.error) ? 1 : 0;
};

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  if (process.argv.includes("--help")) console.log(HELP);
  else await main();
}
