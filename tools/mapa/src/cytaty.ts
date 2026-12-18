import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

/*
 * The check of a System map's citations (ADR-0121 (d)): every `path symbol` of a card names a file
 * of the repository that holds the symbol, so a card goes red the moment the code it names is gone.
 * The pattern: ICM's `scripts/quotes.py` (Van Clief, McDermott, arXiv:2603.16021, MIT), each quote
 * checked word for word against its source. Unlike it, the source is the code itself, not a copy kept
 * beside the map, and a quote is a symbol in a file, not a sentence: the card says what the code does
 * in its own words, the test only that the symbol is still there. No line number (G-1460): any edit
 * above a cited line moved it and failed CI in pull requests that never touched the cited code.
 */

/** A citation: `path/file.ts symbol` (the same pattern as `tools/mapa/index.py`). */
const CITATION = /^([\w./-]+\.[A-Za-z]+) ([A-Za-z_$][\w$]*)$/;

/** The old form with a line number (`file.ts:12`, with or without a symbol), refused. */
const WITH_LINE = /^[\w./-]+\.[A-Za-z]+:\d+/;

/** Anything in backticks. */
const CODE = /`([^`\n]+)`/g;

/** Files of a map folder that are not cards. */
const NOT_CARDS = new Set(["_index.md", "readme.md"]);

const escape = (s: string): string => s.replace(/[$]/g, "\\$");

/** The symbol as a whole word (`$` part of a word, as in TypeScript). */
const word = (symbol: string): RegExp => new RegExp(`(?<![\\w$])${escape(symbol)}(?![\\w$])`);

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
  for (const m of text.matchAll(CODE)) {
    const quote = m[1]!;
    const where = `${rel}:${text.slice(0, m.index).split("\n").length}: \`${quote}\``;
    if (WITH_LINE.test(quote)) {
      problems.push(`${where}: cytat z numerem linii; zapisz \`ścieżka symbol\` (numery linii przesuwa każda zmiana pliku)`);
      continue;
    }
    const c = CITATION.exec(quote);
    if (!c) continue;
    count++;
    const [, path, symbol] = c as unknown as [string, string, string];
    const file = join(root, path);
    if (!sources.has(path)) sources.set(path, existsSync(file) && statSync(file).isFile() ? readFileSync(file, "utf8").split("\n") : []);
    const lines = sources.get(path)!;
    if (lines.length === 0) {
      problems.push(`${where}: nie ma pliku ${path} (ścieżka od korzenia repozytorium)`);
      continue;
    }
    if (!lines.some((l) => word(symbol).test(l))) problems.push(`${where}: w pliku nie ma \`${symbol}\`; popraw kartę`);
  }
  const front = frontOf(text);
  if (front["status"] === "verified") {
    if (!front["date"] || !/^[0-9a-f]{7,40}$/.test(front["commit"] ?? "")) problems.push(`${rel}: status verified bez daty albo commitu (hash) we frontmatter`);
    if (count === 0) problems.push(`${rel}: status verified bez żadnego cytatu \`ścieżka symbol\``);
  }
  return problems;
};

/** Every problem of the cards under `root`/`dir` (none: every citation names a file holding its symbol). */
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
