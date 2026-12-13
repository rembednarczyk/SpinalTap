/**
 * `pnpm seki-cache [--narzedzie <nazwa>] [--wyczysc] [--help]`: what the memory of results (`cache.ts`, ADR-0122 P22)
 * holds per tool (entries, size, the newest), and its clearing.
 */
import { rmSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { CACHE_DIR_DEFAULT, CACHE_MB_DEFAULT, cacheDir, cacheFiles } from "./cache.ts";

export const HELP = [
  "pnpm seki-cache: pokazuje pamięć wyników ciężkich narzędzi (car:probe, reach:equal i lublin:pomiary, hashes:check) i ją czyści.",
  "",
  "Składnia: pnpm seki-cache [--narzedzie <nazwa>] [--wyczysc] [--help]",
  `Wejście:  katalog $SEKI_CACHE (domyślnie ${CACHE_DIR_DEFAULT}; SEKI_CACHE=off wyłącza pamięć), limit $SEKI_CACHE_MB (domyślnie ${CACHE_MB_DEFAULT} MB).`,
  "          Klucz wpisu: narzędzie, drzewo kodu (git, z niezacommitowanymi zmianami dla HEAD), hash plików narzędzia, argumenty.",
  "Wyjście:  na stdout linia na narzędzie: wpisy, rozmiar, wiek najnowszego; z --wyczysc usuwa wpisy (narzędzia albo wszystkie).",
  "          Narzędzia piszą przy trafieniu `baza: z pamięci <klucz 8>`; ich flaga --bez-pamieci liczy od nowa i nadpisuje wpis.",
  "Kody:     0 gotowe, 2 zły argument.",
].join("\n");

const main = (): number => {
  let opt;
  try {
    ({ values: opt } = parseArgs({ options: { narzedzie: { type: "string" }, wyczysc: { type: "boolean" }, help: { type: "boolean", short: "h" } } }));
  } catch (e) {
    console.error(`${(e as Error).message}\n\n${HELP}`);
    return 2;
  }
  if (opt.help) {
    console.log(HELP);
    return 0;
  }
  const dir = cacheDir();
  if (dir === null) {
    console.log("seki-cache: pamięć wyłączona (SEKI_CACHE=off)");
    return 0;
  }
  const files = cacheFiles(dir).filter((f) => !opt.narzedzie || f.tool === opt.narzedzie);
  if (opt.wyczysc) {
    for (const f of files) rmSync(f.file, { force: true });
    if (opt.narzedzie) rmSync(join(dir, opt.narzedzie), { recursive: true, force: true });
    console.log(`seki-cache: usunięto ${files.length} wpisów z ${dir}`);
    return 0;
  }
  const tools = [...new Set(files.map((f) => f.tool))].sort();
  console.log(`seki-cache: ${dir}, ${files.length} wpisów, ${(files.reduce((s, f) => s + f.bytes, 0) / 1048576).toFixed(1)} MB`);
  for (const t of tools) {
    const mine = files.filter((f) => f.tool === t);
    const age = Math.round((Date.now() - mine[0]!.mtimeMs) / 60_000);
    console.log(`  ${t}: ${mine.length} wpisów, ${(mine.reduce((s, f) => s + f.bytes, 0) / 1048576).toFixed(1)} MB, najnowszy ${age} min temu`);
  }
  return 0;
};

process.exitCode = main();
