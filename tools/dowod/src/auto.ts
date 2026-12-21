/**
 * `pnpm mutate --auto-progi` (decision 20.12: six of nine rejections of one night were thresholds
 * tested from one side): the numeric constants of the change, each moved down (×0,5) and up (×3),
 * both expected to fail. A candidate is a `const NAME = <number>` (upper case, `_` and `1_000`
 * allowed, negative too; constants inside objects are not read) in a source file the diff
 * `<base>...<ref>` changed (no test, no `*.d.ts`), whose declaration is in a changed line, or which is
 * used in a changed line: a threshold whose input the change replaces is a threshold of the change
 * (G-1773). A use counts in its own file and in another changed file that imports the name.
 */
import { showAt } from "./cli.ts";
import { git } from "./copies.ts";
import type { MutationRow } from "./outcome.ts";
import { occurrences, type Mutation, type Side } from "./spec.ts";

export const SIDES: readonly Side[] = ["×0,5", "×3"];

export interface Candidate {
  readonly name: string;
  readonly file: string;
  /** 1-based line of the declaration. */
  readonly line: number;
  /** The text the mutation replaces, `const NAME = 3.5;` (once in the file). */
  readonly decl: string;
  readonly literal: string;
  /** Why it is a candidate: its declaration changed, or a changed line uses it (`plik:linia`). */
  readonly reason: string;
}

/** A source of the diff: its path, its text at the ref and its changed (added) lines. */
export interface ChangedSource {
  readonly path: string;
  readonly source: string;
  readonly changed: ReadonlySet<number>;
}

// One declaration on its line, nothing after the number but `;` and a comment (`3 * X` is no candidate).
const DECL = /^\s*(?:export\s+)?(const\s+([A-Z][A-Z0-9_]*)\s*(?::\s*number\s*)?=\s*(-?\s*(?:\d[\d_]*(?:\.[\d_]*)?|\.\d[\d_]*)(?:[eE][+-]?\d+)?)\s*;?)\s*(?:\/\/.*)?$/;

const wordRe = (name: string): RegExp => new RegExp(`(^|[^A-Za-z0-9_$])${name}($|[^A-Za-z0-9_$])`);

/** A test, or a declaration file: not a source of candidates. */
export const isCandidateSource = (path: string): boolean =>
  /\.tsx?$/.test(path) && !path.endsWith(".d.ts") && !/(^|\/)(test|tests|__tests__|e2e)\//.test(path) && !/\.(test|spec)\.tsx?$/.test(path);

const formatNumber = (v: number): string => String(Number(v.toPrecision(12)));

/**
 * The two values of a literal: ×0,5 and ×3. An integer stays an integer: half of its magnitude,
 * rounded half up, with its sign (3 → 2, -3 → -2); when that equals it (only ±1) it moves to 0.
 * Zero has no multiple: it moves to -1 and 1. Null: not a number.
 */
export const mutatedValues = (literal: string): Record<Side, string> | null => {
  const s = literal.replace(/[\s_]/g, "");
  const v = Number(s);
  if (s === "" || !Number.isFinite(v)) return null;
  if (v === 0) return { "×0,5": "-1", "×3": "1" };
  if (/[.eE]/.test(s)) return { "×0,5": formatNumber(v * 0.5), "×3": formatNumber(v * 3) };
  const half = Math.sign(v) * Math.round(Math.abs(v) / 2);
  return { "×0,5": String(half === v ? 0 : half), "×3": String(v * 3) };
};

/** The constants declared in a source, in line order. */
export const constantsIn = (source: string): { name: string; line: number; decl: string; literal: string }[] =>
  source.split("\n").flatMap((text, i) => {
    const m = DECL.exec(text);
    return m && mutatedValues(m[3]!) ? [{ name: m[2]!, line: i + 1, decl: m[1]!, literal: m[3]! }] : [];
  });

/** The lines of `import … from` and `export … from` statements: naming a constant there is no use of it. */
const moduleLines = (source: string): Set<number> => {
  const out = new Set<number>();
  for (const m of source.matchAll(/^(?:import|export)\s[^;]*?\sfrom\s[^;]*;/gm)) {
    const first = source.slice(0, m.index).split("\n").length;
    for (let n = first; n < first + m[0].split("\n").length; n++) out.add(n);
  }
  return out;
};

const imports = (source: string, name: string): boolean => new RegExp(`import\\s[^;]*\\b${name}\\b[^;]*\\sfrom\\s`).test(source);

/**
 * The candidates of the changed sources, in the diff's order (files, then lines): a constant whose
 * declaration changed, or one a changed line uses (its file, or another changed file importing it).
 * A declaration whose text is not once in its file is left out (the mutation could not be made).
 */
export const candidatesOf = (sources: readonly ChangedSource[]): Candidate[] =>
  sources.flatMap((f) =>
    constantsIn(f.source).flatMap((c): Candidate[] => {
      if (occurrences(f.source, c.decl) !== 1) return [];
      const base = { ...c, file: f.path };
      if (f.changed.has(c.line)) return [{ ...base, reason: "stała w zmianie" }];
      const word = wordRe(c.name);
      for (const g of sources) {
        if (g !== f && !imports(g.source, c.name)) continue;
        const [lines, skip] = [g.source.split("\n"), moduleLines(g.source)];
        const use = [...g.changed].sort((a, b) => a - b).find((n) => !skip.has(n) && word.test(lines[n - 1] ?? ""));
        if (use !== undefined) return [{ ...base, reason: `użycie w zmienionej linii ${g.path}:${use}` }];
      }
      return [];
    }),
  );

/** A mutation of the spec already on this constant: same file, and its text the declaration's or a part of it naming the constant. */
export const inSpec = (mutations: readonly Mutation[], c: Candidate): boolean => {
  const core = c.decl.replace(/^const\s+/, "").replace(/;$/, "");
  return mutations.some((m) => m.file === c.file && (m.text.includes(core) || (c.decl.includes(m.text.trim()) && wordRe(c.name).test(m.text))));
};

/** The first `max` items and how many were left out. */
export const limited = <T>(xs: readonly T[], max: number): { run: T[]; skipped: T[] } => ({ run: xs.slice(0, max), skipped: xs.slice(max) });

/** The two mutations of each candidate, `pada` expected; a name already taken gets the file. */
export const autoMutations = (cs: readonly Candidate[], tests: readonly string[], taken: readonly string[] = []): Mutation[] => {
  const names = new Set(taken);
  return cs.flatMap((c) => {
    const values = mutatedValues(c.literal)!;
    return SIDES.map((side) => {
      let name = `${c.name} ${side}`;
      if (names.has(name)) name = `${name} (${c.file})`;
      names.add(name);
      const at = c.decl.lastIndexOf(c.literal);
      const replacement = c.decl.slice(0, at) + values[side] + c.decl.slice(at + c.literal.length);
      return { name, file: c.file, text: c.decl, replacement, tests, expected: "pada" as const, auto: { constant: c.name, side } };
    });
  });
};

/** One line a candidate for `--lista`: where, the values and why. */
export const candidateLine = (c: Candidate): string => {
  const v = mutatedValues(c.literal)!;
  return `${c.name} (${c.file}:${c.line}) = ${c.literal.replace(/\s/g, "")} → ×0,5: ${v["×0,5"]}, ×3: ${v["×3"]}; ${c.reason}`;
};

/**
 * The thresholds no test holds from a side: an automatic mutation that passed. One line a constant,
 * `próg NAME (plik) bez testu z jednej strony: ×0,5` (or both sides).
 */
export const thresholdLines = (rows: readonly MutationRow[]): string[] => {
  const open = new Map<string, Side[]>();
  for (const r of rows) {
    if (!r.auto || r.outcome.result !== "przechodzi" || r.expected !== "pada") continue;
    const key = `${r.auto.constant} (${r.file})`;
    open.set(key, [...(open.get(key) ?? []), r.auto.side]);
  }
  return [...open].map(([k, sides]) => (sides.length === 1 ? `próg ${k} bez testu z jednej strony: ${sides[0]}` : `próg ${k} bez testu z obu stron: ${sides.join(" i ")}`));
};

/** The added lines of a file in the diff `<base>...<sha>` (new side, 1-based). */
export const parseHunks = (diff: string): Set<number> => {
  const out = new Set<number>();
  for (const m of diff.matchAll(/^@@ -\S+ \+(\d+)(?:,(\d+))? @@/gm)) {
    const [start, count] = [Number(m[1]), m[2] === undefined ? 1 : Number(m[2])];
    for (let n = start; n < start + count; n++) out.add(n);
  }
  return out;
};

/** The sources the diff `<base>...<sha>` changed, with their text at `sha` and changed lines, in the diff's order. */
export const changedSources = (root: string, base: string, sha: string): ChangedSource[] =>
  git(root, "diff", "--name-only", "--diff-filter=d", `${base}...${sha}`)
    .split("\n")
    .filter((p) => p !== "" && isCandidateSource(p))
    .map((path) => ({
      path,
      source: showAt(root, sha, path) ?? "",
      changed: parseHunks(git(root, "diff", "-U0", "--no-color", `${base}...${sha}`, "--", path)),
    }));

export interface AutoPlan {
  readonly baseRef: string;
  readonly baseSha: string;
  readonly sha: string;
  readonly max: number;
  /** Source files of the diff (no tests). */
  readonly files: number;
  /** The candidates to run: the first `max` not in the file of mutations. */
  readonly run: readonly Candidate[];
  /** Past `max`, not run. */
  readonly skipped: readonly Candidate[];
  /** Already in the file of mutations (same file, same constant). */
  readonly covered: readonly Candidate[];
}

/** The candidates of the diff `<base>...<sha>`, without the spec's own ones, cut at `max`. */
export const autoPlan = (root: string, a: { base: string; max: number }, sha: string, spec: readonly Mutation[]): AutoPlan => {
  const baseSha = git(root, "rev-parse", "--verify", `${a.base}^{commit}`);
  const sources = changedSources(root, baseSha, sha);
  const all = candidatesOf(sources);
  const { run, skipped } = limited(all.filter((c) => !inSpec(spec, c)), a.max);
  return { baseRef: a.base, baseSha, sha, max: a.max, files: sources.length, run, skipped, covered: all.filter((c) => inSpec(spec, c)) };
};

/** What `--auto-progi` found: the head line, a line a candidate, the ones in the file and past `--max`. */
export const planLines = (p: AutoPlan): string[] => [
  `auto-progi: ${p.baseRef} ${p.baseSha.slice(0, 8)}...${p.sha.slice(0, 8)}, pliki źródeł w diffie: ${p.files}, kandydaci: ${p.run.length + p.skipped.length + p.covered.length}, do uruchomienia: ${p.run.length} (mutacje: ${2 * p.run.length})`,
  ...p.run.map((c) => `  ${candidateLine(c)}`),
  ...(p.covered.length > 0 ? [`już w pliku mutacji: ${p.covered.map((c) => `${c.name} (${c.file})`).join(", ")}`] : []),
  ...(p.skipped.length > 0 ? [`pominięte ponad --max ${p.max}: ${p.skipped.length} (${p.skipped.map((c) => c.name).join(", ")})`] : []),
];
