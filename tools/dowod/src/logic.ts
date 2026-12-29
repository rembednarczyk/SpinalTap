/**
 * `pnpm mutate --auto-linie` (decision of the user 28.12: a third of the blocking findings of the
 * reviews was a wire or a condition no test holds): the logic of the change's lines mutated
 * (`mutators.ts`) in the diff `<base>...<ref>`, `pada` expected. At most `PER_LINE` a line, the
 * wiring first, `--max` in all, and everything left out is counted. The thresholds are `--auto-progi`'s.
 */
import { changedSources, type ChangedSource } from "./auto.ts";
import { git } from "./copies.ts";
import { KINDS, mutantsIn, shaderLines, type Mutant } from "./mutators.ts";
import { resultText, type MutationRow } from "./outcome.ts";
import { applyMutation, occurrences, type Mutation } from "./spec.ts";
import { typedFiles, type Typed } from "./typed.ts";

export const PER_LINE = 2;

export interface Found extends Mutant {
  readonly file: string;
  /** What `now` replaces. */
  readonly was: string;
}

export interface LinesPlan {
  readonly baseRef: string;
  readonly baseSha: string;
  readonly sha: string;
  readonly max: number;
  /** Source files of the diff, and their changed lines. */
  readonly files: number;
  readonly lines: number;
  /** To run, in the diff's order. */
  readonly run: readonly Found[];
  /** The mutation of each of `run`, without its name and tests. */
  readonly texts: readonly { readonly text: string; readonly replacement: string }[];
  /** Past `max`: their types were not checked. */
  readonly overMax: readonly Found[];
  readonly overLine: number;
  /** Already in the file of mutations. */
  readonly covered: readonly Found[];
  /** The type check refuses them, with its reason. */
  readonly refused: readonly { readonly mutant: Found; readonly why: string }[];
  /** Files whose types were not read (no `tsconfig.json`): names and calls of unknown type were left out. */
  readonly untyped: readonly string[];
  /** Changed lines of shaders, a file each. */
  readonly shader: readonly { readonly file: string; readonly lines: number }[];
}

/** The text around `[start, end)` that is once in the source: the range itself, else its whole lines, else with lines before and after. */
export const onceAround = (source: string, start: number, end: number): [number, number] => {
  const lineStart = (at: number): number => source.lastIndexOf("\n", at - 1) + 1;
  const lineEnd = (at: number): number => (source.indexOf("\n", at) < 0 ? source.length : source.indexOf("\n", at));
  const once = (a: number, b: number): boolean => occurrences(source, source.slice(a, b)) === 1 && source.indexOf(source.slice(a, b)) === a;
  if (once(start, end)) return [start, end];
  let [a, b] = [start === 0 ? 0 : lineStart(start), lineEnd(end)];
  while (!once(a, b) && (a > 0 || b < source.length)) [a, b] = [a === 0 ? 0 : lineStart(a - 1), b === source.length ? b : lineEnd(b + 1)];
  return [a, b];
};

const textsOf = (source: string, m: Mutant): { text: string; replacement: string } => {
  const [a, b] = onceAround(source, m.start, m.end);
  return { text: source.slice(a, b), replacement: source.slice(a, m.start) + m.now + source.slice(m.end, b) };
};

/**
 * The order of trying: the wiring before decisions before arithmetic; within a rank the first of its
 * kind on a line before the second, and the files by turns, so `--max` cuts all of them alike.
 */
export const inTurn = (byFile: readonly (readonly Found[])[]): Found[] =>
  byFile
    .flatMap((ms, f) => {
      const seen = new Map<string, number>();
      return ms.map((m, i) => {
        const key = `${m.line} ${m.kind}`;
        const nth = m.whole ? PER_LINE : (seen.get(key) ?? 0);
        if (!m.whole) seen.set(key, nth + 1);
        return { m, keys: [KINDS[m.kind], nth, i, f] };
      });
    })
    .sort((a, b) => a.keys.map((k, i) => k - b.keys[i]!).find((d) => d !== 0) ?? 0)
    .map((x) => x.m);

const mutatedSource = (source: string, text: string, replacement: string): string | null => {
  const r = applyMutation(source, text, replacement);
  return "source" in r ? r.source : null;
};

/** The choice from the changed sources; `typed` gives each file's tree, types and type check. */
export const chooseLines = (sources: readonly ChangedSource[], typed: (path: string) => Typed, max: number, spec: readonly Mutation[]): Omit<LinesPlan, "baseRef" | "baseSha" | "sha"> => {
  const shader: { file: string; lines: number }[] = [];
  const untyped: string[] = [];
  const checks = new Map<string, Typed["refuses"]>();
  const byFile = sources.map((s): Found[] => {
    const t = typed(s.path);
    checks.set(s.path, t.refuses);
    if (!t.checker) untyped.push(s.path);
    const n = shaderLines(t.file, s.changed).length;
    if (n > 0) shader.push({ file: s.path, lines: n });
    return mutantsIn(t.file, t.checker, s.changed).map((m) => ({ ...m, file: s.path, was: s.source.slice(m.start, m.end) }));
  });
  const text = new Map(sources.map((s) => [s.path, s.source]));
  const own = new Set(spec.map((m) => `${m.file}\n${mutatedSource(text.get(m.file) ?? "", m.text, m.replacement)}`));
  const perLine = new Map<string, number>();
  const run: { found: Found; made: { text: string; replacement: string } }[] = [];
  const [overMax, covered, refused]: [Found[], Found[], { mutant: Found; why: string }[]] = [[], [], []];
  let overLine = 0;
  for (const m of inTurn(byFile)) {
    const source = text.get(m.file)!;
    const mutated = source.slice(0, m.start) + m.now + source.slice(m.end);
    const at = `${m.file}:${m.line}`;
    if (own.has(`${m.file}\n${mutated}`)) covered.push(m);
    else if ((perLine.get(at) ?? 0) >= PER_LINE) overLine++;
    else if (run.length >= max) {
      overMax.push(m);
      perLine.set(at, (perLine.get(at) ?? 0) + 1);
    } else {
      const why = checks.get(m.file)!(mutated, m.dead ? [m.dead[0] + m.now.length - m.was.length, m.dead[1] + m.now.length - m.was.length] : undefined);
      if (why !== null) refused.push({ mutant: m, why });
      else {
        run.push({ found: m, made: textsOf(source, m) });
        perLine.set(at, (perLine.get(at) ?? 0) + 1);
      }
    }
  }
  const order = new Map(sources.map((s, i) => [s.path, i]));
  run.sort((a, b) => order.get(a.found.file)! - order.get(b.found.file)! || a.found.start - b.found.start || a.found.end - b.found.end);
  return { max, files: sources.length, lines: sources.reduce((n, s) => n + s.changed.size, 0), run: run.map((r) => r.found), texts: run.map((r) => r.made), overMax, overLine, covered, refused, untyped, shader };
};

/** What `--auto-linie` runs for the diff `<base>...<sha>`; generated sources are data, not logic. */
export const linesPlan = (root: string, a: { base: string; max: number }, sha: string, spec: readonly Mutation[]): LinesPlan => {
  const baseSha = git(root, "rev-parse", "--verify", `${a.base}^{commit}`);
  const sources = changedSources(root, baseSha, sha).filter((s) => !s.path.includes(".generated."));
  return { baseRef: a.base, baseSha, sha, ...chooseLines(sources, typedFiles(root, new Map(sources.map((s) => [s.path, s.source]))), a.max, spec) };
};

const SHOWN = 70;
const short = (s: string): string => {
  const one = s.replace(/\s+/g, " ").trim();
  return one.length > SHOWN ? `${one.slice(0, SHOWN)}…` : one;
};
const goneText = (now: string): string => (now === ";" ? "(usunięte)" : now);

/** `plik:linia <było> → <jest>`. */
export const lineText = (m: Found): string => `${m.file}:${m.line} ${short(m.was)} → ${goneText(short(m.now))}`;

/** The plan's mutations, `pada` expected; the name says where and what kind (no comma: `--only` splits at it). */
export const lineMutations = (plan: Pick<LinesPlan, "run" | "texts">, tests: readonly string[], taken: readonly string[] = []): Mutation[] => {
  const names = new Set(taken);
  return plan.run.map((m, i) => {
    const base = `${m.file.split("/").at(-1)}:${m.line} ${m.kind}`;
    let name = base;
    for (let n = 2; names.has(name); n++) name = `${base} ${n}`;
    names.add(name);
    return { name, file: m.file, ...plan.texts[i]!, tests, expected: "pada" as const, line: { text: lineText(m), symbol: m.symbol } };
  });
};

/** What `--auto-linie` found: the head line, a line a mutation, and everything it left out. */
export const linesPlanLines = (p: LinesPlan): string[] => {
  const shader = p.shader.reduce((n, s) => n + s.lines, 0);
  const found = p.run.length + p.overMax.length + p.overLine + p.covered.length + p.refused.length;
  return [
    `auto-linie: ${p.baseRef} ${p.baseSha.slice(0, 8)}...${p.sha.slice(0, 8)}, pliki źródeł w diffie: ${p.files}, zmienione linie: ${p.lines}, możliwe mutacje: ${found}, do uruchomienia: ${p.run.length}`,
    ...p.run.map((m) => `  ${m.kind}: ${lineText(m)}`),
    `pominięte: ponad --max ${p.max}: ${p.overMax.length}, ponad ${PER_LINE} na linię: ${p.overLine}, odrzuca je kontrola typów: ${p.refused.length}, już w pliku mutacji: ${p.covered.length}`,
    ...(p.untyped.length > 0 ? [`bez typów (brak tsconfig.json z tym plikiem; nazwy i wywołania nieznanego typu pominięte): ${p.untyped.join(", ")}`] : []),
    ...(shader > 0 ? [`UWAGA: zmienione linie shadera (GLSL) bez żadnej mutacji: ${shader} (${p.shader.map((s) => `${s.file}: ${s.lines}`).join(", ")}); sprawdź je obrazem albo własnym plikiem mutacji`] : []),
  ];
};

/**
 * What the run says of the changed lines: `<plik:linia> <było> → <jest> przeżywa` for each mutation
 * no test sees, then those without an answer (a time limit, an error) and those only a test file that
 * did not load noticed: neither is a test that holds the line.
 */
export const survivorLines = (rows: readonly MutationRow[], mutations: readonly Mutation[]): string[] => {
  const marks = new Map(mutations.flatMap((m) => (m.line && m.expected === "pada" ? [[m.name, m.line.text] as const] : [])));
  const mine = rows.flatMap((r) => (marks.has(r.name) ? [{ r, text: marks.get(r.name)! }] : []));
  if (mine.length === 0) return [];
  const alive = mine.filter(({ r }) => r.outcome.result === "przechodzi");
  const unclear = mine.filter(({ r }) => (r.outcome.result !== "przechodzi" && r.outcome.result !== "pada") || (r.outcome.result === "pada" && (r.outcome.loadOnly || r.baselineFails.length > 0)));
  return [
    ...alive.map(({ text }) => `${text} przeżywa`),
    ...unclear.map(({ r, text }) => `${text} nierozstrzygnięta: ${r.baselineFails.length > 0 ? "test pada też bez mutacji" : resultText(r.outcome)}`),
    `auto-linie: ${mine.length} mutacji, wykryte przez test: ${mine.length - alive.length - unclear.length}, przeżywa: ${alive.length}, nierozstrzygnięte: ${unclear.length}`,
  ];
};
