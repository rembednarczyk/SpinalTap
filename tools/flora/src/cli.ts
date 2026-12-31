import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { TREE_CROWN, TREE_KIND, TREE_TOP } from "../../../packages/core/src/world/trees.ts";
import { fetchTrees } from "./fetch.ts";
import { readParts } from "./glb.ts";
import { hedgeOf, litterOf, shrubOf } from "./plants.ts";
import { type Size, type TreeShape, shapeOf } from "./shape.ts";
import { tableText } from "./table.ts";

const HELP = `Generator flory (ADR-0143, P3g): z przepisów na drzewa, krzewy, żywopłoty i opadłe liście robi kształty, które gra rysuje swoją korą i swoimi liśćmi.
Użycie: pnpm flora [--pobierz] [--modele <katalog>]
Wejście: tools/flora/recipes.json, {"name", "species", "query"}; "species" to lime|maple|chestnut|oak|poplar (po trzy drzewa) albo shrub|hedge|litter. "query" to część
  linku z https://freetreegenerator.com po znaku zapytania: ustaw roślinę suwakami na stronie, skopiuj link i dopisz go tutaj.
  --pobierz: ściąga brakujące modele przyciskiem strony (ok. 20 s na sztukę); bez tego brak modelu to błąd.
  --modele: gdzie leżą modele (domyślnie reports/flora, poza repozytorium: warunki strony pozwalają brać modele do gry, a kodu i tekstur nie).
Wyjście: packages/engine/src/renderer/mapcity/flora-shapes.generated.ts (osie gałęzi z grubością i miejsca liści, najwyżej kilka KB na sztukę).
Kody: 0 zapisane, 1 brak modelu albo błąd, 2 zły argument.`;

const ROOT = resolve(import.meta.dirname, "../../..");
export const TABLE = join(ROOT, "packages/engine/src/renderer/mapcity/flora-shapes.generated.ts");
/** The trunks' radii of the game's trees (`TRUNK`, `prop-green.ts`). */
const TRUNK = [0.26, 0.26, 0.26, 0.42, 0.44] as const;
/** And how high their crowns begin: people and the camera pass under. */
const CROWN = [3.6, 3.3, 3.1, 2.9, 3.4] as const;
/** As many leaves as make the triangles of the species' leafy tree of 20.11 (5.9 to 9.3 thousand), with some nine hundred of wood. */
const CLUMPS = [74, 88, 108, 116, 96] as const;
const BRANCHES = 34;
/** The shrub of three blobs it stands for (`shrubs`, `prop-green.ts`): 1.25 m high, some 1.3 m to its sides. */
const SHRUB = { top: 1.2, reach: 1.15, stem: 0.022 } as const;
const SHRUB_BUDGET = { branches: 14, clumps: 62 } as const;
const HEDGE_PLACES = 110;
const DRIFT_LEAVES = 40;

interface Recipe {
  readonly name: string;
  readonly species: keyof typeof TREE_KIND | "shrub" | "hedge" | "litter";
  readonly query: string;
}

const main = async (args: readonly string[]): Promise<number> => {
  if (args.includes("--help")) return (console.log(HELP), 0);
  const at = args.indexOf("--modele");
  const left = args.filter((a, i) => a !== "--pobierz" && i !== at && (at < 0 || i !== at + 1));
  if (left.length || (at >= 0 && !args[at + 1])) return (console.error(`zły argument: ${left.join(" ") || "--modele bez katalogu"}\n\n${HELP}`), 2);
  const models = resolve(at >= 0 ? args[at + 1]! : join(ROOT, "reports/flora"));
  const recipes = JSON.parse(readFileSync(join(ROOT, "tools/flora/recipes.json"), "utf8")) as Recipe[];
  const fileOf = (r: Recipe): string => join(models, `${r.name}.glb`);
  if (args.includes("--pobierz")) await fetchTrees(recipes.map((r) => ({ query: r.query, file: fileOf(r) })), console.log);
  const missing = recipes.filter((r) => !existsSync(fileOf(r)));
  if (missing.length) return (console.error(`brak modeli: ${missing.map((r) => r.name).join(", ")} (dodaj --pobierz)`), 1);
  const partsOf = (kind: Recipe["species"]) => recipes.filter((r) => r.species === kind).map((r) => readParts(readFileSync(fileOf(r))));
  const kinds = Object.entries(TREE_KIND) as [keyof typeof TREE_KIND, number][];
  const trees = kinds.sort((a, b) => a[1] - b[1]).map(([name, k]) => recipes.filter((r) => r.species === name).map((r): TreeShape => {
    const size: Size = { top: TREE_TOP[k]! - 0.4, crown: CROWN[k]!, reach: TREE_CROWN[k]! - 0.4, trunk: TRUNK[k]! };
    const shape = shapeOf(readParts(readFileSync(fileOf(r))), size, { branches: BRANCHES, clumps: CLUMPS[k]! });
    console.log(`${r.name}: gałęzi ${shape.branches.length}, węzłów ${shape.branches.flat().length}, kęp ${shape.clumps.length}`);
    return shape;
  }));
  const shrubs = partsOf("shrub").map((p) => shrubOf(p, SHRUB, SHRUB_BUDGET));
  const hedges = partsOf("hedge").map((p) => hedgeOf(p, HEDGE_PLACES));
  const litter = partsOf("litter").map((p) => litterOf(p, DRIFT_LEAVES));
  console.log(`krzewy ${shrubs.length}, żywopłoty ${hedges.length}, opadłe liście ${litter.map((l) => l.length).join(" i ")} sztuk`);
  writeFileSync(TABLE, tableText({ trees, shrubs, hedges, litter }));
  console.log(`zapisane: ${TABLE}`);
  return 0;
};

process.exitCode = await main(process.argv.slice(2));
