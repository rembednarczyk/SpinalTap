/**
 * The entry file limit (ADR-0121 (c)). `CLAUDE.md` is in the context of every turn of every
 * session and agent, so it only routes: start of a session, package ownership, the hard rules in
 * short, the Definition of Done and a "task → file" table. Everything else lives in the file a
 * line of the table points to. Counted in bytes of UTF-8, so a Polish letter costs two.
 */

/** Largest `CLAUDE.md` in bytes (ADR-0121 (c): "CLAUDE.md do 4 KB"). */
export const ENTRY_LIMIT = 4096;

/** What is wrong with the entry file, or `undefined` when it fits the limit. */
export function entryOverLimit(text: string, limit: number = ENTRY_LIMIT): string | undefined {
  const bytes = Buffer.byteLength(text, "utf8");
  if (bytes <= limit) return undefined;
  return (
    `CLAUDE.md has ${bytes} B, limit ${limit} B (ADR-0121 (c)). Move a section to the file it belongs to ` +
    `(table "Gdzie szukać" in CLAUDE.md, e.g. docs/zasady-lokacji.md, ADR-0046, ADR-0054, docs/agenci-kroki/) ` +
    `and leave one pointer line in CLAUDE.md; do not raise the limit.`
  );
}
