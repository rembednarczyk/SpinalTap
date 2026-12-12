import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

/*
 * The check of a System map's citations (ADR-0121 (d)): every `path:line symbol` of a card names a
 * line of the repository that holds the symbol, so a card goes red the moment its code moves. The
 * pattern: ICM's `scripts/quotes.py` (Van Clief, McDermott, arXiv:2603.16021, MIT), each quote checked
 * word for word against its source. Unlike it, the source is the code itself, not a copy kept beside
 * the map, and a quote is a symbol on a line, not a sentence: the card says what the line does in its
 * own words, the test only that the line is still the symbol's.
 */

/** A citation: `path/file.ts:123 symbol` (the same pattern as `tools/mapa/index.py`). */
const CITATION = /^([\w./-]+\.[A-Za-z]+):(\d+) ([A-Za-z_$][\w$]*)$/;

/** Anything in backticks that looks like a citation (`file.ts:12`, with or without a symbol). */
const CITATION_LIKE = /`([^`\n]*\.[A-Za-z]+:\d+[^`\n]*)`/g;

/** Files of a map folder that are not cards. */
const NOT_CARDS = new Set(["_index.md", "readme.md"]);

const escape = (s: string): string => s.replace(/[$]/g, "\\$");

/** The symbol as a whole word (`$` part of a word, as in TypeScript). */
const word = (symbol: string): RegExp => new RegExp(`(?<![\\w$])${escape(symbol)}(?![\\w$])`);

/** Where the symbol is declared (`const`, `function`, `interface`, a method or a property), else first named; 1-based, 0 when absent. */
const declaredAt = (lines: readonly string[], symbol: string): number => {
  const s = escape(symbol);
  const decl = new RegExp(`(?:\\b(?:const|let|var|function|interface|type|class|enum)\\s+${s}(?![\\w$]))|^\\s*(?:readonly\\s+)?${s}\\??\\s*[(:<=]`);
  const at = lines.findIndex((l) => decl.test(l));
  if (at >= 0) return at + 1;
  return lines.findIndex((l) => word(symbol).test(l)) + 1;
};

/** The card's frontmatter fields (`key: value` lines between the `---`). */
const frontOf = (text: string): Record<string, string> => {
  const m = /^---\n([\s\S]*?)\n---/.exec(text);
  const out: Record<string, string> = {};
  for (const line of m?.[1]?.split("\n") ?? []) {
    const kv = /^(\w+):\s*(.*)$/.exec(line);
    if (kv) out[kv[1]!] = kv[2]!.trim();
  }
  return out;
};

/** The cards under `dir` (every `.md` but the indexes), sorted. */
const cardsIn = (dir: string): string[] =>
  readdirSync(dir)
    .sort()
    .flatMap((name) => {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) return cardsIn(path);
      return name.endsWith(".md") && !NOT_CARDS.has(name.toLowerCase()) ? [path] : [];
    });

/** The problems of one card's citations, each naming the card's line and the citation to fix. */
const checkCard = (root: string, card: string, sources: Map<string, string[]>): string[] => {
  const text = readFileSync(card, "utf8");
  const rel = relative(root, card);
  const problems: string[] = [];
  let count = 0;
  for (const m of text.matchAll(CITATION_LIKE)) {
    const quote = m[1]!;
    const where = `${rel}:${text.slice(0, m.index).split("\n").length}: \`${quote}\``;
    const c = CITATION.exec(quote);
    if (!c) {
      problems.push(`${where}: cytat bez symbolu albo w złej formie; zapisz \`ścieżka:linia symbol\``);
      continue;
    }
    count++;
    const [, path, at, symbol] = c as unknown as [string, string, string, string];
    const file = join(root, path);
    if (!sources.has(path)) sources.set(path, existsSync(file) && statSync(file).isFile() ? readFileSync(file, "utf8").split("\n") : []);
    const lines = sources.get(path)!;
    if (lines.length === 0) {
      problems.push(`${where}: nie ma pliku ${path} (ścieżka od korzenia repozytorium)`);
      continue;
    }
    const line = Number(at);
    if (line >= 1 && line <= lines.length && word(symbol).test(lines[line - 1]!)) continue;
    const found = declaredAt(lines, symbol);
    const hint = found > 0 ? `jest w linii ${found}; popraw numer w karcie` : `nie ma go w pliku; popraw kartę`;
    problems.push(`${where}: w linii ${line} nie ma \`${symbol}\` (${hint})`);
  }
  const front = frontOf(text);
  if (front["status"] === "verified") {
    if (!front["date"] || !/^[0-9a-f]{7,40}$/.test(front["commit"] ?? "")) problems.push(`${rel}: status verified bez daty albo commitu (hash) we frontmatter`);
    if (count === 0) problems.push(`${rel}: status verified bez żadnego cytatu \`ścieżka:linia symbol\``);
  }
  return problems;
};

/** Every problem of the cards under `root`/`dir` (none: every citation stands on its symbol). */
export const checkMap = (root: string, dir: string): string[] => {
  const sources = new Map<string, string[]>();
  return cardsIn(join(root, dir)).flatMap((card) => checkCard(root, card, sources));
};

/** The folders of `root`/`dir` holding cards (each has its `_index.md`). */
export const clustersOf = (root: string, dir: string): string[] =>
  readdirSync(join(root, dir))
    .filter((name) => statSync(join(root, dir, name)).isDirectory())
    .sort()
    .map((name) => join(dir, name));
