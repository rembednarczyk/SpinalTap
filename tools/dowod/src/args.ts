/**
 * The options of `pnpm mutate` and `pnpm dowod`. A list option (`--files`, `--only`) takes the
 * words after it up to the next option, and commas inside them: `--files a.ts b.ts` and
 * `--files a.ts,b.ts` are the same.
 */

export const MUTATE_USAGE = "użycie: pnpm mutate <plik-mutacji.json> [--out <katalog>] [--only <nazwa,…>] [--ref HEAD] [--no-baseline] [--timeout 900] [--no-lock]";
export const DOWOD_USAGE = "użycie: pnpm dowod <test…> --files <ścieżki…> [--base origin/main] [--ref HEAD] [--out <katalog>] [--timeout 900] [--no-lock]";

export const TIMEOUT_DEFAULT_S = 900;

interface Common {
  readonly out: string | null;
  readonly ref: string;
  readonly timeoutS: number;
  readonly noLock: boolean;
}

export interface MutateArgs extends Common {
  readonly spec: string;
  readonly only: readonly string[];
  readonly baseline: boolean;
}

export interface DowodArgs extends Common {
  readonly tests: readonly string[];
  readonly files: readonly string[];
  readonly base: string;
}

const LISTS = new Set(["--only", "--files"]);
const VALUES = new Set(["--out", "--ref", "--timeout", "--base"]);
const FLAGS = new Set(["--no-baseline", "--no-lock"]);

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

export const parseMutateArgs = (argv: readonly string[]): MutateArgs => {
  const { pos, lists, values, flags } = split(argv);
  if (values.has("--base") || lists.has("--files")) throw new Error("--base i --files są opcjami pnpm dowod");
  if (pos.length !== 1) throw new Error("jeden plik mutacji");
  return { ...common(values, flags), spec: pos[0]!, only: lists.get("--only") ?? [], baseline: !flags.has("--no-baseline") };
};

export const parseDowodArgs = (argv: readonly string[]): DowodArgs => {
  const { pos, lists, values, flags } = split(argv);
  if (lists.has("--only") || flags.has("--no-baseline")) throw new Error("--only i --no-baseline są opcjami pnpm mutate");
  const files = lists.get("--files") ?? [];
  if (pos.length === 0) throw new Error("co najmniej jeden test");
  if (files.length === 0) throw new Error("--files: pliki zmiany, które wracają do bazy");
  return { ...common(values, flags), tests: pos, files, base: values.get("--base") ?? "origin/main" };
};
