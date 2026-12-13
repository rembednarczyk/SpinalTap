/**
 * `pnpm narzedzia [nazwa] [--zapisz]` (ADR-0122 P11): the agents' tools with one line each (the first
 * line of their `--help`), one tool's full help, or the cheat sheet written to `docs/agenci-kroki/`.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { CHEAT_SHEET, cheatSheet, formatErrors, helpOf, helpsOf, skipReason, toolsOf } from "./lista.ts";

const HELP = `Narzędzia agentów z package.json: lista z opisem, pełna pomoc jednego, ściąga w docs.
Użycie: pnpm narzedzia [<nazwa>] [--zapisz]
Wejście: skrypty root package.json poza pominiętymi (gra, bake i import mapy: tools/narzedzia/src/lista.ts);
  opis każdego to pierwsza linia jego \`--help\`.
Wyjście: bez nazwy „nazwa  opis” na narzędzie; z nazwą pełna pomoc; --zapisz przepisuje
  docs/agenci-kroki/narzedzia.md (pomoc wszystkich, jak sprawdza test tools/code-health).
Kody: 0 gotowe, 1 narzędzie bez poprawnej pomocy (lista i --zapisz wypisują które), 2 nieznana nazwa.`;

const ROOT = resolve(import.meta.dirname, "../../..");

const main = async (argv: readonly string[]): Promise<number> => {
  if (argv.includes("--help") || argv.includes("-h")) {
    console.log(HELP);
    return 0;
  }
  const scripts = (JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")) as { scripts: Record<string, string> }).scripts;
  const tools = toolsOf(scripts);
  const name = argv.find((a) => !a.startsWith("--"));
  if (name !== undefined) {
    const tool = tools.find((t) => t.name === name);
    if (!tool) {
      const why = skipReason(name);
      console.error(why ? `narzedzia: ${name} bez pomocy (${why})` : `narzedzia: nie ma narzędzia ${name}; lista: pnpm narzedzia`);
      return 2;
    }
    const h = await helpOf(ROOT, tool);
    console.log(h.text);
    return h.code === 0 ? 0 : 1;
  }
  const helps = await helpsOf(ROOT, tools);
  const bad = helps.filter((h) => h.code !== 0 || formatErrors(h.text).length > 0);
  if (argv.includes("--zapisz")) {
    if (bad.length === 0) writeFileSync(join(ROOT, CHEAT_SHEET), cheatSheet(helps, scripts));
    console.log(bad.length === 0 ? `${CHEAT_SHEET} zapisany (${helps.length} narzędzi)` : `${CHEAT_SHEET} bez zmian`);
  } else {
    const width = Math.max(...helps.map((h) => h.name.length));
    for (const h of helps) console.log(`${h.name.padEnd(width)}  ${h.code === 0 ? h.text.split("\n")[0] : "(brak pomocy)"}`);
  }
  for (const h of bad) console.error(`narzedzia: ${h.name}: ${h.code !== 0 ? `--help kod ${h.code}` : formatErrors(h.text).join("; ")}`);
  return bad.length === 0 ? 0 : 1;
};

process.exitCode = await main(process.argv.slice(2));
