/**
 * Sections of an ADR by their headings (ADR-0122 P12), pure: the text in, the lines out. A section runs
 * from its heading to the next heading of the same or a higher level; a stage is a table row whose
 * first cell is the stage's name, plus the sections whose heading names the stage as a whole word.
 */

export interface Heading {
  /** 1-based line of the heading in the file. */
  readonly line: number;
  readonly level: number;
  readonly text: string;
}

export interface Piece {
  /** 1-based first and last line in the file. */
  readonly from: number;
  readonly to: number;
  readonly lines: readonly string[];
}

/** How many sections a fragment may match before the tool lists them instead of printing them all. */
export const MAX_SECTIONS = 4;

const HEADING = /^(#{1,6}) (.*)$/;

/** The headings outside code fences, in file order. */
export const headings = (lines: readonly string[]): Heading[] => {
  const out: Heading[] = [];
  let fence = false;
  lines.forEach((l, i) => {
    if (l.startsWith("```")) fence = !fence;
    const m = fence ? null : HEADING.exec(l);
    if (m) out.push({ line: i + 1, level: m[1]!.length, text: m[2]! });
  });
  return out;
};

/** The section under a heading, without the blank lines at its end. */
export const sectionOf = (lines: readonly string[], all: readonly Heading[], h: Heading): Piece => {
  const next = all.find((o) => o.line > h.line && o.level <= h.level);
  let to = next ? next.line - 1 : lines.length;
  while (to > h.line && lines[to - 1]!.trim() === "") to--;
  return { from: h.line, to, lines: lines.slice(h.line - 1, to) };
};

const escape = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const word = (token: string): RegExp => new RegExp(`(?<![\\p{L}\\p{N}])${escape(token)}(?![\\p{L}\\p{N}])`, "iu");

/** Table rows whose first cell is the token (a stage of a „Etapy” or plan table). */
export const stageRows = (lines: readonly string[], token: string): Piece[] => {
  const t = token.toLowerCase();
  const out: Piece[] = [];
  lines.forEach((l, i) => {
    const first = /^\|([^|]*)\|/.exec(l)?.[1]?.trim().replace(/^\*\*|\*\*$/g, "");
    if (first !== undefined && first.toLowerCase() === t) out.push({ from: i + 1, to: i + 1, lines: [l] });
  });
  return out;
};

/**
 * The headings a query picks: those naming it as a whole word, else those containing it (both
 * without case); a heading inside an already picked section is dropped (its text is printed).
 */
export const pickedHeadings = (all: readonly Heading[], lines: readonly string[], query: string): Heading[] => {
  const q = query.toLowerCase();
  const rx = word(query);
  const whole = all.filter((h) => rx.test(h.text));
  const hits = whole.length > 0 ? whole : all.filter((h) => h.text.toLowerCase().includes(q));
  const out: Heading[] = [];
  for (const h of hits) {
    const inside = out.some((o) => h.line <= sectionOf(lines, all, o).to);
    if (!inside) out.push(h);
  }
  return out;
};

/** `12: ## Kontekst` per heading. */
export const tocLines = (all: readonly Heading[]): string[] => all.map((h) => `${h.line}: ${"#".repeat(h.level)} ${h.text}`);

export type Answer = { readonly code: 0 | 1; readonly lines: readonly string[] };

/** The answer for a query in an ADR's text: rows and sections with their ranges, or why not. */
export const answer = (file: string, text: string, query: string | undefined): Answer => {
  const lines = text.split("\n");
  const all = headings(lines);
  if (query === undefined || query === "") return { code: 0, lines: [`${file}: ${lines.length} linii, ${all.length} nagłówków`, ...tocLines(all)] };
  const rows = stageRows(lines, query);
  const picked = pickedHeadings(all, lines, query);
  if (rows.length === 0 && picked.length === 0) return { code: 1, lines: [`adr: brak „${query}” w nagłówkach ani w pierwszej kolumnie tabel ${file}; spis: pnpm adr <numer>`] };
  if (picked.length > MAX_SECTIONS) {
    return { code: 1, lines: [`adr: „${query}” pasuje do ${picked.length} sekcji ${file}; zawęź fragment:`, ...tocLines(picked)] };
  }
  const out: string[] = [];
  const range = (p: Piece): string => (p.to > p.from ? `${p.from}-${p.to}` : `${p.from}`);
  for (const r of rows) out.push(`${file}:${range(r)} (wiersz tabeli)`, ...r.lines, "");
  for (const h of picked) {
    const s = sectionOf(lines, all, h);
    out.push(`${file}:${range(s)}`, ...s.lines, "");
  }
  return { code: 0, lines: out.slice(0, -1) };
};
