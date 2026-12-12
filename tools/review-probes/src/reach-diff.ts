/**
 * The comparison of `pnpm reach:equal`: two `ProbeRun`s (the tree and the ref) reader by reader, and each run with
 * itself (the backward order and the chunk alone against the forward order). Pure, so the tests feed it runs of a
 * fixture.
 */
import type { Item, ProbeRun, Records } from "./reach-probe.ts";

export interface Difference {
  /** `<where>|<reader>` (a chunk, `komórki <chunk>`, `świat <point>`). */
  readonly key: string;
  /** What is compared: `HEAD/<ref>`, or one run's order (`kolejność wstecz`, `chunk sam`). */
  readonly what: string;
  /** The first differing element, both sides. */
  readonly first: string;
}

const side = (i: Item | undefined): string => (i ? i[2] : "(brak)");

/**
 * The first element where `b` differs from `a`, or null: element by element and the lengths, or with `subset` only
 * `b`'s elements, each against `a`'s of the same label.
 */
export const firstDifference = (a: readonly Item[], b: readonly Item[], names: readonly [string, string], subset = false): string | null => {
  if (subset) {
    const byLabel = new Map(a.map((i) => [i[0], i]));
    const diff = b.find((i) => byLabel.get(i[0])?.[1] !== i[1]);
    return diff ? `${diff[0]}: ${names[0]} ${side(byLabel.get(diff[0]))} | ${names[1]} ${diff[2]}` : null;
  }
  const n = Math.max(a.length, b.length);
  for (let k = 0; k < n; k++) {
    if (a[k]?.[1] === b[k]?.[1] && a[k]?.[0] === b[k]?.[0]) continue;
    const label = a[k]?.[0] ?? b[k]![0];
    const lengths = a.length === b.length ? "" : ` (długość ${a.length} → ${b.length})`;
    return `${label}${lengths}: ${names[0]} ${side(a[k])} | ${names[1]} ${side(b[k])}`;
  }
  return null;
};

/** Every key of `a` or `b` whose lists differ. */
export const diffRecords = (a: Records, b: Records, names: readonly [string, string], what: string, subset = false): Difference[] => {
  const keys = subset ? Object.keys(b) : [...new Set([...Object.keys(a), ...Object.keys(b)])];
  const out: Difference[] = [];
  for (const key of keys) {
    const first = firstDifference(a[key] ?? [], b[key] ?? [], names, subset && key.startsWith("komórki "));
    if (first !== null) out.push({ key, what, first });
  }
  return out;
};

/** A run against itself: the backward order and the chunk alone, each against the forward order. */
export const orderDifferences = (run: ProbeRun, tag: string): Difference[] => [
  ...diffRecords(run.forward, run.backward, ["naprzód", "wstecz"], `${tag}: kolejność wstecz`, true),
  ...diffRecords(run.forward, run.alone, ["w kolejności", "sam"], `${tag}: chunk sam w świeżym grafie`, true),
];

/** All the differences: each run with itself, then the tree against the ref. */
export const reachDifferences = (head: ProbeRun, ref: ProbeRun, names: readonly [string, string]): Difference[] => [
  ...orderDifferences(head, names[0]),
  ...orderDifferences(ref, names[1]),
  ...diffRecords(ref.forward, head.forward, [names[1], names[0]], `${names[0]} wobec ${names[1]}`),
];

/** The report: one line when equal, else a line of the count, then each comparison and its differences (at most `limit`). */
export const reachReport = (diffs: readonly Difference[], scope: string, limit = 40): string => {
  if (diffs.length === 0) return `reach:equal: równe (${scope})`;
  const lines = [`reach:equal: RÓŻNE, ${diffs.length} różnic (${scope})`];
  let what = "";
  for (const d of diffs.slice(0, limit)) {
    if (d.what !== what) lines.push(`${(what = d.what)}:`);
    const [where, reader] = d.key.split("|");
    lines.push(`- ${where}, ${reader}: ${d.first}`);
  }
  if (diffs.length > limit) lines.push(`- … i ${diffs.length - limit} więcej (pełna lista w --out)`);
  return lines.join("\n");
};
