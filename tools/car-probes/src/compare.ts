/**
 * The comparison of `pnpm car:probe`: a family's rows of the ref and of the tree, case by case. Pure, so the tests feed
 * it rows of a fixture. A case changed when its end state's hash differs; the list puts first the cases whose outcome
 * changed (an overturn more or less, a save apart), then the largest change of the family's first shown number.
 */
import type { Case, Family, Row, Value } from "./family.ts";

export interface Change {
  readonly key: string;
  readonly outcome: readonly [string, string];
  readonly values: Readonly<Record<string, readonly [Value, Value]>>;
}

export interface Comparison {
  readonly table: readonly { readonly label: string; readonly ref: number | string; readonly head: number | string }[];
  readonly cases: number;
  /** Cases whose end state differs to the bit. */
  readonly bits: number;
  /** Cases whose outcome differs. */
  readonly outcomes: number;
  /** Cases in one side only (the families' samples differ between the trees' probes: none when it is one probe). */
  readonly missing: number;
  /** The changed cases whose shown numbers differ, in the list's order. */
  readonly changes: readonly Change[];
}

const delta = (a: Value, b: Value): number => (typeof a === "number" && typeof b === "number" ? Math.abs(a - b) : a === b ? 0 : Infinity);

export const compareFamily = (f: Family<Case>, ref: readonly Row[], head: readonly Row[]): Comparison => {
  const refBy = new Map(ref.map((r) => [r.key, r]));
  const headKeys = new Set(head.map((r) => r.key));
  const a = f.summary(ref);
  const b = f.summary(head);
  const table = a.map((m, i) => ({ label: m.label, ref: m.value, head: b[i]?.value ?? "–" }));
  let bits = 0;
  let outcomes = 0;
  const changes: (Change & { order: number })[] = [];
  for (const h of head) {
    const r = refBy.get(h.key);
    if (!r || r.hash === h.hash) continue;
    bits++;
    const outcome = [f.outcome(r), f.outcome(h)] as const;
    const moved = outcome[0] !== outcome[1];
    if (moved) outcomes++;
    const values = Object.fromEntries(f.shown.map((k) => [k, [r.v[k] ?? null, h.v[k] ?? null] as const]));
    if (!moved && f.shown.every((k) => delta(r.v[k] ?? null, h.v[k] ?? null) === 0)) continue;
    const first = f.shown[0]!;
    changes.push({ key: h.key, outcome, values, order: (moved ? 1e12 : 0) + Math.min(1e11, delta(r.v[first] ?? null, h.v[first] ?? null)) });
  }
  changes.sort((x, y) => y.order - x.order);
  const missing = ref.filter((r) => !headKeys.has(r.key)).length + head.filter((h) => !refBy.has(h.key)).length;
  return { table, cases: head.length, bits, outcomes, missing, changes: changes.map(({ order: _order, ...c }) => c) };
};

const show = (v: Value): string => (v === null ? "–" : String(v));

/** A family's lines: its name and scope, the table ref | tree (a star where they differ), and up to `limit` changes. */
export const familyReport = (name: string, c: Comparison, names: readonly [string, string], limit = 20): string[] => {
  const width = Math.max(...c.table.map((t) => t.label.length), 10);
  const col = Math.max(names[0].length, 8);
  const lines = [`${name}: ${c.cases} przebiegów; zmienione co do bitu ${c.bits}, wynik inny ${c.outcomes}${c.missing ? `, bez pary ${c.missing}` : ""}`];
  lines.push(`  ${"".padEnd(width)}  ${names[0].padStart(col)}  ${names[1]}`);
  for (const t of c.table) lines.push(`  ${t.label.padEnd(width)}  ${String(t.ref).padStart(col)}  ${String(t.head)}${String(t.ref) === String(t.head) ? "" : "  *"}`);
  for (const ch of c.changes.slice(0, limit)) {
    const nums = Object.entries(ch.values).map(([k, [a, b]]) => `${k} ${show(a)}→${show(b)}`);
    const out = ch.outcome[0] === ch.outcome[1] ? ch.outcome[0] : `${ch.outcome[0]} → ${ch.outcome[1]}`;
    lines.push(`  - ${ch.key}: ${out}; ${nums.join(", ")}`);
  }
  if (c.changes.length > limit) lines.push(`  - … i ${c.changes.length - limit} więcej (pełna lista w --out)`);
  return lines;
};

/** A family's lines for one tree alone (no ref): the table and the count. */
export const aloneReport = (name: string, f: Family<Case>, rows: readonly Row[], tree: string): string[] => {
  const t = f.summary(rows);
  const width = Math.max(...t.map((m) => m.label.length), 10);
  return [`${name}: ${rows.length} przebiegów (${tree})`, ...t.map((m) => `  ${m.label.padEnd(width)}  ${String(m.value)}`)];
};
