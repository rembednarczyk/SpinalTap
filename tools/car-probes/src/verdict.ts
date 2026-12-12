/**
 * The verdict of `pnpm car:probe all --ref <ref>` (ADR-0122 P2): one table over all the families of the numbers that
 * say worse or better (`Family.headline`: overturns by side and by nose, jumps, cars lying, rightings, mirror pairs
 * apart, saves apart to the bit, the floor in a block, steps with it > 2 cm), the ref's and the tree's side by side,
 * flagged REGRESJA where the tree's is higher than the ref's by more than the number's margin. Pure, so the tests feed it
 * rows; the hand tables it stands for are the verifiers' (v1668b, 12.12).
 */
import { join } from "node:path";
import type { Case, Family, Row } from "./family.ts";

export type Flag = "REGRESJA" | "lepiej" | "";

export interface VerdictLine {
  readonly family: string;
  readonly label: string;
  readonly ref: number;
  readonly head: number;
  readonly flag: Flag;
}

/** Lower is better: worse past `tol` above the ref, better past `tol` below it, the same within. */
export const flagOf = (ref: number, head: number, tol = 0): Flag => {
  // To 12 digits: 0.125 - 0.124 is 0.0010000000000000009 in binary, a millimetre, not past a margin of one.
  const d = Number((head - ref).toPrecision(12));
  if (d > tol) return "REGRESJA";
  if (-d > tol) return "lepiej";
  return "";
};

/**
 * The headline numbers of `names` (in their order) for the ref's rows and the tree's, one line each, flagged. Both
 * sides are counted by this tree's families, so their lines are the same (a family's labels do not hang on its rows).
 */
export const verdict = (names: readonly string[], families: Readonly<Record<string, Family<Case>>>, ref: Readonly<Record<string, readonly Row[]>>, head: Readonly<Record<string, readonly Row[]>>): VerdictLine[] =>
  names.flatMap((name) => {
    const f = families[name]!;
    const a = f.headline(ref[name] ?? []);
    const b = f.headline(head[name] ?? []);
    return b.map((h, i) => ({ family: name, label: h.label, ref: a[i]!.value, head: h.value, flag: flagOf(a[i]!.value, h.value, h.tol ?? 0) }));
  });

const show = (v: number): string => String(v);

/** The table: a header with the count of regressions, then family | number | ref | tree | flag. */
export const verdictReport = (lines: readonly VerdictLine[], names: readonly [string, string]): string[] => {
  const worse = lines.filter((l) => l.flag === "REGRESJA").length;
  const better = lines.filter((l) => l.flag === "lepiej").length;
  const fw = Math.max(6, ...lines.map((l) => l.family.length));
  const lw = Math.max(10, ...lines.map((l) => l.label.length));
  const cw = Math.max(8, names[0].length, ...lines.map((l) => show(l.ref).length));
  const hw = Math.max(8, names[1].length, ...lines.map((l) => show(l.head).length));
  const out = [`werdykt (niżej lepiej): regresje ${worse}, lepiej ${better}, bez zmian ${lines.length - worse - better}`];
  out.push(`  ${"rodzina".padEnd(fw)}  ${"".padEnd(lw)}  ${names[0].padStart(cw)}  ${names[1].padStart(hw)}`);
  for (const l of lines) out.push(`  ${l.family.padEnd(fw)}  ${l.label.padEnd(lw)}  ${show(l.ref).padStart(cw)}  ${show(l.head).padStart(hw)}${l.flag ? `  ${l.flag}` : ""}`.trimEnd());
  return out;
};

/** Where `--out` puts the results: a `.json` path is the JSON alone (as before P2), else a directory with both. */
export const outFiles = (out: string): { json: string; table: string | null; dir: string | null } =>
  out.endsWith(".json") ? { json: out, table: null, dir: null } : { json: join(out, "car-probe.json"), table: join(out, "car-probe.txt"), dir: out };
