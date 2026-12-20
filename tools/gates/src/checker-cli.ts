/**
 * `node tools/gates/src/checker-cli.ts typecheck|lint`: the typecheck and lint gates of `pnpm gates`
 * with their memory (`checkers.ts`, `memory.ts`). The same checks as `pnpm typecheck` and `pnpm
 * lint`; `SEKI_CACHE=off` checks everything from nothing. Exit 0 when green, 1 when not, 2 on a
 * wrong argument.
 */
import { availableParallelism } from "node:os";
import { spawnSync } from "node:child_process";
import { runLint, runTypecheck, workspaceTypechecks } from "./checkers.ts";
import { memoryDir } from "./memory.ts";

const HELP = `Bramki typecheck i lint z pamięcią: te same sprawdzenia co pnpm typecheck i pnpm lint.
Użycie: node tools/gates/src/checker-cli.ts typecheck|lint
Wejście: pakiety workspace ze skryptem typecheck (tsc --incremental, najwyżej GATES_TSC_JOBS naraz, domyślnie
  liczba rdzeni do 4); eslint . --cache --cache-strategy content. Pamięć innego drzewa z /tmp/seki-gates-memory,
  gdy drzewo nie ma własnej; SEKI_CACHE=off sprawdza wszystko od zera.
Wyjście: linie tsc jak pnpm -r (<katalog> typecheck: …), wyjście ESLint bez zmian.
Kody: 0 zielone, 1 błędy, 2 zły argument.`;

const main = async (): Promise<number> => {
  const what = process.argv[2];
  if (what === "--help" || (what !== "typecheck" && what !== "lint")) {
    console.log(HELP);
    return what === "--help" ? 0 : 2;
  }
  const root = spawnSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).stdout.trim();
  if (!root) throw new Error("poza repozytorium git");
  const memory = memoryDir();
  if (what === "lint") return runLint(root, memory);
  const t0 = Date.now();
  const pkgs = workspaceTypechecks(root);
  const jobs = Number(process.env.GATES_TSC_JOBS) || Math.min(4, availableParallelism());
  const r = await runTypecheck(root, pkgs, { jobs, memory, print: (l) => console.log(l) });
  const mem = memory === null ? "bez pamięci" : `pamięć z innego drzewa: ${r.seeded}`;
  console.log(`typecheck: ${pkgs.length} pakietów, padło ${r.failed.length}${r.failed.length ? ` (${r.failed.join(", ")})` : ""}, ${jobs} naraz, ${mem}, ${Math.round((Date.now() - t0) / 1000)} s`);
  return r.code;
};

process.exitCode = await main();
