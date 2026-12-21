/**
 * The options of `pnpm mutate` and `pnpm dowod`. A list option (`--files`, `--only`) takes the
 * words after it up to the next option, and commas inside them: `--files a.ts b.ts` and
 * `--files a.ts,b.ts` are the same.
 */

export const MUTATE_USAGE =
  "użycie: pnpm mutate <plik-mutacji.json> [--auto-progi [--base origin/main] [--testy <ścieżki…>] [--lista] [--max 20]] [--out <katalog>] [--only <nazwa,…>] [--ref HEAD] [--no-baseline] [--timeout 900] [--no-lock]\n" +
  "        pnpm mutate --auto-progi [--testy <ścieżki…>] [--base origin/main] [--lista] [--max 20] […]";
export const DOWOD_USAGE = "użycie: pnpm dowod <test…> --files <ścieżki…> [--base origin/main] [--ref HEAD] [--out <katalog>] [--timeout 900] [--no-lock]";

export const TIMEOUT_DEFAULT_S = 900;
/** `--max` of `--auto-progi`: more candidates run only the first ones in the diff's order. */
export const AUTO_MAX_DEFAULT = 20;

interface Common {
  readonly out: string | null;
  readonly ref: string;
  readonly timeoutS: number;
  readonly noLock: boolean;
}

export interface MutateArgs extends Common {
  /** Null: `--auto-progi` without a file of mutations. */
  readonly spec: string | null;
  readonly only: readonly string[];
  readonly baseline: boolean;
  /** `--auto-progi`: the change's numeric constants, ×0,5 and ×3 (`auto.ts`); null without it. */
  readonly auto: AutoArgs | null;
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

const LISTS = new Set(["--only", "--files", "--testy"]);
const VALUES = new Set(["--out", "--ref", "--timeout", "--base", "--max"]);
const FLAGS = new Set(["--no-baseline", "--no-lock", "--auto-progi", "--lista"]);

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

const autoArgs = (lists: Map<string, string[]>, values: Map<string, string>, flags: Set<string>): AutoArgs | null => {
  if (!flags.has("--auto-progi")) {
    const stray = ["--base", "--testy", "--lista", "--max"].filter((o) => values.has(o) || lists.has(o) || flags.has(o));
    if (stray.length > 0) throw new Error(`${stray.join(", ")}: tylko z --auto-progi (--base bez niego to opcja pnpm dowod)`);
    return null;
  }
  const max = Number(values.get("--max") ?? AUTO_MAX_DEFAULT);
  if (!Number.isInteger(max) || max < 1) throw new Error("--max: liczba całkowita ≥ 1");
  if (lists.has("--testy") && lists.get("--testy")!.length === 0) throw new Error("--testy: co najmniej jedna ścieżka");
  return { base: values.get("--base") ?? "origin/main", tests: lists.get("--testy") ?? [], list: flags.has("--lista"), max };
};

export const parseMutateArgs = (argv: readonly string[]): MutateArgs => {
  const { pos, lists, values, flags } = split(argv);
  if (lists.has("--files")) throw new Error("--files jest opcją pnpm dowod");
  const auto = autoArgs(lists, values, flags);
  if (pos.length > 1 || (pos.length === 0 && !auto)) throw new Error("jeden plik mutacji (bez pliku tylko z --auto-progi)");
  return { ...common(values, flags), spec: pos[0] ?? null, only: lists.get("--only") ?? [], baseline: !flags.has("--no-baseline"), auto };
};

export const parseDowodArgs = (argv: readonly string[]): DowodArgs => {
  const { pos, lists, values, flags } = split(argv);
  const mutateOnly = ["--only", "--no-baseline", "--auto-progi", "--testy", "--lista", "--max"].filter((o) => lists.has(o) || flags.has(o) || values.has(o));
  if (mutateOnly.length > 0) throw new Error(`${mutateOnly.join(", ")}: opcje pnpm mutate`);
  const files = lists.get("--files") ?? [];
  if (pos.length === 0) throw new Error("co najmniej jeden test");
  if (files.length === 0) throw new Error("--files: pliki zmiany, które wracają do bazy");
  return { ...common(values, flags), tests: pos, files, base: values.get("--base") ?? "origin/main" };
};
