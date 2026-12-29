/**
 * The options of `pnpm mutate` and `pnpm dowod`. A list option (`--files`, `--only`) takes the
 * words after it up to the next option, and commas inside them: `--files a.ts b.ts` and
 * `--files a.ts,b.ts` are the same.
 */

export const MUTATE_USAGE =
  "użycie: pnpm mutate <plik-mutacji.json> [--auto-progi] [--auto-linie] [--base origin/main] [--testy <ścieżki…>] [--lista] [--max <n>] [--out <katalog>] [--only <nazwa,…>] [--ref HEAD] [--no-baseline] [--timeout 900] [--no-lock] [--ci [--maszyny 8]] [--po <mutate.json,…>] [--czesc k/n]\n" +
  "        pnpm mutate --auto-progi --auto-linie [--testy <ścieżki…>] [--base origin/main] [--lista] [--max <n>] […]";
export const DOWOD_USAGE = "użycie: pnpm dowod <test…> --files <ścieżki…> [--base origin/main] [--ref HEAD] [--out <katalog>] [--timeout 900] [--no-lock]";

import { MACHINES_DEFAULT, MACHINES_MAX } from "./remote.ts";

export const TIMEOUT_DEFAULT_S = 900;
/** `--max` of `--auto-progi`: more candidates run only the first ones in the diff's order. */
export const AUTO_MAX_DEFAULT = 20;
/** `--max` of `--auto-linie`: mutations, the wiring first. */
export const LINES_MAX_DEFAULT = 40;

interface Common {
  readonly out: string | null;
  readonly ref: string;
  readonly timeoutS: number;
  readonly noLock: boolean;
}

export interface MutateArgs extends Common {
  /** Null: `--auto-progi` or `--auto-linie` without a file of mutations. */
  readonly spec: string | null;
  readonly only: readonly string[];
  readonly baseline: boolean;
  /** `--auto-progi`: the change's numeric constants, ×0,5 and ×3 (`auto.ts`); null without it. */
  readonly auto: AutoArgs | null;
  /** `--auto-linie`: the logic of the change's lines (`logic.ts`); without it none. */
  readonly lines?: AutoArgs;
  /** `--ci`: on GitHub's machines (`ci.ts`), at most so many; null: on this one. */
  readonly ci: { readonly machines: number } | null;
  /** `--po`: earlier results, the newest first (`since.ts`). */
  readonly after: readonly string[];
  /** `--czesc k/n`: every n-th mutation from the k-th; null: all. */
  readonly part: { readonly k: number; readonly n: number } | null;
}

export interface AutoArgs {
  readonly base: string;
  /** `--testy`: the tests of the automatic mutations (empty: the file's `testy`, else the related ones). */
  readonly tests: readonly string[];
  /** `--lista`: only the candidates, nothing run. */
  readonly list: boolean;
  readonly max: number;
}

export interface DowodArgs extends Common {
  readonly tests: readonly string[];
  readonly files: readonly string[];
  readonly base: string;
}

const LISTS = new Set(["--only", "--files", "--testy", "--po"]);
const VALUES = new Set(["--out", "--ref", "--timeout", "--base", "--max", "--maszyny", "--czesc"]);
const FLAGS = new Set(["--no-baseline", "--no-lock", "--auto-progi", "--auto-linie", "--lista", "--ci"]);

/** Positionals, list options, value options and flags; an unknown option throws. */
const split = (argv: readonly string[]): { pos: string[]; lists: Map<string, string[]>; values: Map<string, string>; flags: Set<string> } => {
  const pos: string[] = [];
  const lists = new Map<string, string[]>();
  const values = new Map<string, string>();
  const flags = new Set<string>();
  let list: string[] | null = null;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!;
    if (a.startsWith("--")) {
      const [name, inline] = a.includes("=") ? [a.slice(0, a.indexOf("=")), a.slice(a.indexOf("=") + 1)] : [a, null];
      list = null;
      if (LISTS.has(name)) {
        list = lists.get(name) ?? [];
        lists.set(name, list);
        if (inline !== null) list.push(...inline.split(",").filter(Boolean));
      } else if (VALUES.has(name)) {
        const v = inline ?? argv[++i];
        if (v === undefined || v.startsWith("--")) throw new Error(`${name}: brak wartości`);
        values.set(name, v);
      } else if (FLAGS.has(name)) flags.add(name);
      else throw new Error(`nieznana opcja ${name}`);
    } else if (list) list.push(...a.split(",").filter(Boolean));
    else pos.push(a);
  }
  return { pos, lists, values, flags };
};

const common = (values: Map<string, string>, flags: Set<string>): Common => {
  const timeoutS = Number(values.get("--timeout") ?? TIMEOUT_DEFAULT_S);
  if (!Number.isFinite(timeoutS) || timeoutS <= 0) throw new Error("--timeout: liczba sekund > 0");
  return { out: values.get("--out") ?? null, ref: values.get("--ref") ?? "HEAD", timeoutS, noLock: flags.has("--no-lock") };
};

/** The options of the automatic mutations, for each of the two that is asked for. */
const autoArgs = (lists: Map<string, string[]>, values: Map<string, string>, flags: Set<string>): { auto: AutoArgs | null; lines?: AutoArgs } => {
  const [thresholds, logic] = [flags.has("--auto-progi"), flags.has("--auto-linie")];
  if (!thresholds && !logic) {
    const stray = ["--base", "--testy", "--lista", "--max"].filter((o) => values.has(o) || lists.has(o) || flags.has(o));
    if (stray.length > 0) throw new Error(`${stray.join(", ")}: tylko z --auto-progi albo --auto-linie (--base bez nich to opcja pnpm dowod)`);
    return { auto: null };
  }
  const given = values.get("--max");
  if (given !== undefined && (!Number.isInteger(Number(given)) || Number(given) < 1)) throw new Error("--max: liczba całkowita ≥ 1");
  if (lists.has("--testy") && lists.get("--testy")!.length === 0) throw new Error("--testy: co najmniej jedna ścieżka");
  const of = (max: number): AutoArgs => ({ base: values.get("--base") ?? "origin/main", tests: lists.get("--testy") ?? [], list: flags.has("--lista"), max: Number(given ?? max) });
  return { auto: thresholds ? of(AUTO_MAX_DEFAULT) : null, ...(logic ? { lines: of(LINES_MAX_DEFAULT) } : {}) };
};

const ciArgs = (values: Map<string, string>, flags: Set<string>): MutateArgs["ci"] => {
  if (!flags.has("--ci")) {
    if (values.has("--maszyny")) throw new Error("--maszyny: tylko z --ci");
    return null;
  }
  const local = ["--no-baseline", "--no-lock", "--czesc", "--timeout"].filter((o) => flags.has(o) || values.has(o));
  if (local.length > 0) throw new Error(`${local.join(", ")}: nie z --ci`);
  const machines = Number(values.get("--maszyny") ?? MACHINES_DEFAULT);
  if (!Number.isInteger(machines) || machines < 1 || machines > MACHINES_MAX) throw new Error(`--maszyny: liczba całkowita od 1 do ${MACHINES_MAX}`);
  return { machines };
};

const partArg = (v: string | undefined): MutateArgs["part"] => {
  if (v === undefined) return null;
  const m = /^(\d+)\/(\d+)$/.exec(v);
  const [k, n] = [Number(m?.[1]), Number(m?.[2])];
  if (!m || k < 1 || k > n) throw new Error("--czesc: k/n, 1 ≤ k ≤ n");
  return { k, n };
};

export const parseMutateArgs = (argv: readonly string[]): MutateArgs => {
  const { pos, lists, values, flags } = split(argv);
  if (lists.has("--files")) throw new Error("--files jest opcją pnpm dowod");
  const made = autoArgs(lists, values, flags);
  if (pos.length > 1 || (pos.length === 0 && !made.auto && !made.lines)) throw new Error("jeden plik mutacji (bez pliku tylko z --auto-progi albo --auto-linie)");
  return { ...common(values, flags), spec: pos[0] ?? null, only: lists.get("--only") ?? [], baseline: !flags.has("--no-baseline"), ...made, ci: ciArgs(values, flags), after: lists.get("--po") ?? [], part: partArg(values.get("--czesc")) };
};

export const parseDowodArgs = (argv: readonly string[]): DowodArgs => {
  const { pos, lists, values, flags } = split(argv);
  const mutateOnly = ["--only", "--no-baseline", "--auto-progi", "--auto-linie", "--testy", "--lista", "--max", "--ci", "--maszyny", "--po", "--czesc"].filter((o) => lists.has(o) || flags.has(o) || values.has(o));
  if (mutateOnly.length > 0) throw new Error(`${mutateOnly.join(", ")}: opcje pnpm mutate`);
  const files = lists.get("--files") ?? [];
  if (pos.length === 0) throw new Error("co najmniej jeden test");
  if (files.length === 0) throw new Error("--files: pliki zmiany, które wracają do bazy");
  return { ...common(values, flags), tests: pos, files, base: values.get("--base") ?? "origin/main" };
};
