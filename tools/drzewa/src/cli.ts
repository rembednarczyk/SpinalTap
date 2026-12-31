import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { TREE_CROWN, TREE_KIND, TREE_TOP } from "../../../packages/core/src/world/trees.ts";
import { fetchTrees } from "./fetch.ts";
import { readParts } from "./glb.ts";
import { type Size, type TreeShape, shapeOf } from "./shape.ts";
import { tableText } from "./table.ts";

const HELP = `Nasz generator drzew (ADR-0143, P3g): z przepisu na drzewo robi kształt, który gra rysuje swoją korą i swoimi liśćmi.
Użycie: pnpm drzewa [--pobierz] [--modele <katalog>]
Wejście: tools/drzewa/przepisy.json, po trzy przepisy na gatunek: {"name", "species": lime|maple|chestnut|oak|poplar, "query"}. "query" to część
  linku z https://freetreegenerator.com po znaku zapytania: ustaw drzewo suwakami na stronie, skopiuj link i dopisz go tutaj.
  --pobierz: ściąga brakujące modele przyciskiem strony (ok. 20 s na drzewo); bez tego brak modelu to błąd.
  --modele: gdzie leżą modele (domyślnie reports/drzewa, poza repozytorium: warunki strony pozwalają brać modele do gry, a kodu i tekstur nie).
Wyjście: packages/engine/src/renderer/mapcity/tree-shapes.generated.ts (osie gałęzi z grubością i miejsca kęp liści, kilka KB na drzewo).
Kody: 0 zapisane, 1 brak modelu albo błąd, 2 zły argument.`;

const ROOT = resolve(import.meta.dirname, "../../..");
export const TABLE = join(ROOT, "packages/engine/src/renderer/mapcity/tree-shapes.generated.ts");
/** The trunks' radii of the game's trees (`TRUNK`, `prop-green.ts`). */
const TRUNK = [0.26, 0.26, 0.26, 0.42, 0.45] as const;
/** And how high their crowns begin: people and the camera pass under. */
const CROWN = [3.6, 3.3, 3.1, 2.9, 3.4] as const;
/** The town's leafy tree is 6 to 7 thousand triangles: some nine hundred of wood, the rest in leaves. */
const BUDGET = { branches: 46, clumps: 84 };

interface Recipe {
  readonly name: string;
  readonly species: keyof typeof TREE_KIND;
  readonly query: string;
}

const main = async (args: readonly string[]): Promise<number> => {
  if (args.includes("--help")) return (console.log(HELP), 0);
  const at = args.indexOf("--modele");
  const left = args.filter((a, i) => a !== "--pobierz" && i !== at && (at < 0 || i !== at + 1));
  if (left.length || (at >= 0 && !args[at + 1])) return (console.error(`zły argument: ${left.join(" ") || "--modele bez katalogu"}\n\n${HELP}`), 2);
  const models = resolve(at >= 0 ? args[at + 1]! : join(ROOT, "reports/drzewa"));
  const recipes = JSON.parse(readFileSync(join(ROOT, "tools/drzewa/przepisy.json"), "utf8")) as Recipe[];
  const fileOf = (r: Recipe): string => join(models, `${r.name}.glb`);
  if (args.includes("--pobierz")) await fetchTrees(recipes.map((r) => ({ query: r.query, file: fileOf(r) })), console.log);
  const missing = recipes.filter((r) => !existsSync(fileOf(r)));
  if (missing.length) return (console.error(`brak modeli: ${missing.map((r) => r.name).join(", ")} (dodaj --pobierz)`), 1);
  const shapes = Object.values(TREE_KIND).map((k) => recipes.filter((r) => TREE_KIND[r.species] === k).map((r): TreeShape => {
    const size: Size = { top: TREE_TOP[k]! - 0.4, crown: CROWN[k]!, reach: TREE_CROWN[k]! - 0.4, trunk: TRUNK[k]! };
    const shape = shapeOf(readParts(readFileSync(fileOf(r))), size, BUDGET);
    console.log(`${r.name}: gałęzi ${shape.branches.length}, węzłów ${shape.branches.flat().length}, kęp ${shape.clumps.length}`);
    return shape;
  }));
  writeFileSync(TABLE, tableText(shapes));
  console.log(`zapisane: ${TABLE}`);
  return 0;
};

process.exitCode = await main(process.argv.slice(2));
