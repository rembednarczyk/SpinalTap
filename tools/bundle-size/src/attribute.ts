/**
 * Which source file each byte of a built JS file comes from, by its source map (v3), the way
 * `source-map-explorer` counts: a mapped segment owns the generated text up to the next segment on
 * its line. Text no segment maps (the bundler's glue) goes to `UNMAPPED`.
 */
import { gzipSync } from "node:zlib";

export const UNMAPPED = "(unmapped)";

export interface SourceMapV3 {
  readonly version: number;
  readonly sources: readonly (string | null)[];
  readonly sourceRoot?: string;
  readonly mappings: string;
}

const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const B64_INDEX = new Map([...B64].map((c, i) => [c, i]));

/** One segment's fields from base64 VLQ: the deltas the map stores. */
export const decodeVlq = (segment: string): number[] => {
  const out: number[] = [];
  let value = 0;
  let shift = 0;
  for (const c of segment) {
    const digit = B64_INDEX.get(c);
    if (digit === undefined) throw new Error(`not base64 VLQ: ${segment}`);
    value += (digit & 31) << shift;
    if (digit & 32) {
      shift += 5;
      continue;
    }
    out.push(value & 1 ? -(value >>> 1) : value >>> 1);
    value = 0;
    shift = 0;
  }
  return out;
};

/** A stretch of a generated line, `[start, end)` in UTF-16 units, and its source index or -1. */
export interface Span {
  readonly line: number;
  readonly start: number;
  readonly end: number;
  readonly source: number;
}

/** The spans of every generated line: each segment up to the next, glue before the first as -1. */
export const spansOf = (map: SourceMapV3, lines: readonly string[]): Span[] => {
  const spans: Span[] = [];
  let source = 0;
  const groups = map.mappings.split(";");
  for (let line = 0; line < lines.length; line++) {
    const length = lines[line]!.length;
    const marks: { col: number; source: number }[] = [];
    let col = 0;
    for (const seg of (groups[line] ?? "").split(",")) {
      if (seg === "") continue;
      const f = decodeVlq(seg);
      col += f[0]!;
      if (f.length >= 4) source += f[1]!;
      marks.push({ col, source: f.length >= 4 ? source : -1 });
    }
    if (marks.length === 0 || marks[0]!.col > 0) spans.push({ line, start: 0, end: Math.min(marks[0]?.col ?? length, length), source: -1 });
    for (let i = 0; i < marks.length; i++) {
      const start = Math.min(marks[i]!.col, length);
      const end = Math.min(marks[i + 1]?.col ?? length, length);
      if (end > start) spans.push({ line, start, end, source: marks[i]!.source });
    }
  }
  return spans.filter((s) => s.end > s.start);
};

/** A group's bytes in a file: minified (UTF-8) and gzip of its text alone, concatenated in order. */
export interface GroupSize {
  readonly min: number;
  readonly gzip: number;
}

/**
 * Bytes of `code` per group, with `groupOf` naming the group of a source (already resolved by the
 * caller) or of `UNMAPPED`. Gzip of a group is of its own text, so the groups' gzip does not add up
 * to the file's: a report, not an invoice.
 */
export const sizeByGroup = (code: string, map: SourceMapV3, groupOf: (source: string) => string): Map<string, GroupSize> => {
  const lines = code.split("\n");
  const parts = new Map<string, string[]>();
  for (const span of spansOf(map, lines)) {
    const name = span.source < 0 ? UNMAPPED : (map.sources[span.source] ?? UNMAPPED);
    const group = groupOf(name);
    const list = parts.get(group) ?? [];
    list.push(lines[span.line]!.slice(span.start, span.end));
    parts.set(group, list);
  }
  const out = new Map<string, GroupSize>();
  for (const [group, list] of parts) {
    const text = list.join("");
    out.set(group, { min: Buffer.byteLength(text), gzip: gzipSync(text).length });
  }
  return out;
};
