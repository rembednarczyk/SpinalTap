/**
 * The gates of the Definition of Done (`CLAUDE.md`, `docs/agenci-zasady.md`) in their order, from
 * the cheapest, and the options of `pnpm gates`. Pure: the commands as argument lists, the
 * packages of a change from its file names, the options from argv.
 */
import type { Reader } from "./parse.ts";

export const GATES = ["typecheck", "lint", "depcheck", "code-health", "test:related", "test:rerun", "hashes:check", "build"] as const;
export type GateName = (typeof GATES)[number];

export interface Gate {
  readonly name: GateName;
  /**
   * Taken through the machine's heavy-task lock (`seki-heavy`, two slots a machine). `hashes:check`
   * takes a slot itself and only to run its tests: a tree it checked before comes from its memory
   * without the wait (measurement 19.12: 139 s of 153 waited for a slot).
   */
  readonly heavy: boolean;
  readonly reader: Reader;
}

export const GATE: Readonly<Record<GateName, Gate>> = {
  typecheck: { name: "typecheck", heavy: false, reader: "tsc" },
  lint: { name: "lint", heavy: false, reader: "eslint" },
  depcheck: { name: "depcheck", heavy: false, reader: "depcruise" },
  "code-health": { name: "code-health", heavy: false, reader: "vitest" },
  "test:related": { name: "test:related", heavy: false, reader: "vitest" },
  "test:rerun": { name: "test:rerun", heavy: true, reader: "rerun" },
  "hashes:check": { name: "hashes:check", heavy: false, reader: "hashes" },
  build: { name: "build", heavy: true, reader: "build" },
};

/**
 * Gates that run beside the others from the start of a run, not in their turn: `build` reads no
 * test file and writes outside the tree (`buildOutOf`) or into `packages/app/dist`, which no other
 * gate reads (ESLint, tsc, dependency-cruiser and Vitest leave `dist` out), so its wait for a slot
 * of the lock and its run go while the light gates check. `hashes:check` stays in its turn after
 * the tests: its copies of the golden tests lie in the tree while it runs (lesson 17.11).
 */
export const BESIDE: readonly GateName[] = ["build"];

/**
 * What an author runs before handing a change over (decision of the user 31.12): the types, the lint and the change's
 * own tests. The rest runs in CI on the pull request, whose machines are not shared with the other agents: here a run of
 * all of them took 27 min and its tests timed out under the load. `--bez-ci` brings them back when CI is down.
 */
export const AUTHORS: readonly GateName[] = ["typecheck", "lint", "test:related"];

/** A gate's file name: `test:related` → `test-related`. */
export const slug = (g: GateName): string => g.replace(":", "-");

/** The Vitest JSON report a gate writes, relative to the output directory (null: none). */
export const reportOf = (g: GateName): string | null =>
  g === "code-health" ? "code-health.json" : g === "test:related" ? "test-related.json" : g === "test:rerun" ? "test-rerun/first.json" : null;

/**
 * Where the build gate builds, removed after it (null: `--keep-dist`, into `packages/app/dist`, kept
 * for the author's e2e). Not `packages/app/dist` by default: an e2e run beside the gates (another
 * agent, a second terminal) serves its preview from there and lost it to the build (G-1535).
 */
export const buildOutOf = (out: string, keepDist: boolean): string | null => (keepDist ? null : `${out}/dist`);

/**
 * The command of a gate, run from the repository's root; `out` is the absolute output directory,
 * `heavy` the lock's command (`["/home/user/bin/seki-heavy"]`).
 */
export const commandOf = (
  g: GateName,
  ctx: { readonly out: string; readonly pkgs: readonly string[]; readonly heavy: readonly string[]; readonly keepDist?: boolean; readonly noCi?: boolean },
): string[] => {
  const json = (f: string): string[] => ["--reporter=default", "--reporter=json", `--outputFile.json=${ctx.out}/${f}`];
  const lock = GATE[g].heavy ? ctx.heavy : [];
  switch (g) {
    case "typecheck":
    case "lint":
      // The checks of `pnpm typecheck` and `pnpm lint` with the memory of tsc and ESLint (`checkers.ts`).
      return ["node", "tools/gates/src/checker-cli.ts", g];
    case "depcheck":
      // Not `pnpm -s`: under it `pnpm -r` keeps the packages' own output to itself (`gateEnv`).
      return ["pnpm", g];
    case "code-health":
      return ["pnpm", "exec", "vitest", "run", "tools/code-health", ...json("code-health.json")];
    case "test:related":
      return ["node", "tools/test-related/src/related.ts", ...(ctx.noCi ? [] : ["--own"]), "--", ...json("test-related.json")];
    case "test:rerun":
      return [...lock, "node", "tools/test-rerun/src/rerun.ts", ...ctx.pkgs, "--log-dir", `${ctx.out}/test-rerun`];
    case "hashes:check":
      // No lock here: check.ts takes a slot for its test run only (`GATE`).
      return ["node", "tools/hashes/src/check.ts", "--out", `${ctx.out}/hashes.json`];
    case "build": {
      // The same `vite build` as CI's, only the output elsewhere; `--emptyOutDir` because it is outside the app's root.
      const dir = buildOutOf(ctx.out, ctx.keepDist ?? false);
      return dir ? [...lock, "pnpm", "build", "--outDir", dir, "--emptyOutDir"] : [...lock, "pnpm", "build"];
    }
  }
};

/**
 * The environment of a gate: Vitest capped at two workers unless set, no colours, and without the
 * silence of `pnpm -s gates` (it passes `npm_config_reporter=silent` on; `npm_config_loglevel=silent`
 * does the same), under which `pnpm -r typecheck` keeps tsc's errors to itself.
 */
export const gateEnv = (env: NodeJS.ProcessEnv): NodeJS.ProcessEnv => {
  const out: NodeJS.ProcessEnv = { ...env, VITEST_MAX_WORKERS: env.VITEST_MAX_WORKERS ?? "2", NO_COLOR: "1", FORCE_COLOR: "0" };
  for (const k of Object.keys(out)) if (/^npm_config_(loglevel|reporter)$/i.test(k)) delete out[k];
  return out;
};

/**
 * The environment of one gate: `gateEnv`, and for `code-health` without the warming of the whole
 * city in the shared project's `globalSetup` (`tools/city-cache/src/warm-city.ts`), which none of its
 * tests reads: in a new work tree it was 40 of the gate's 43-44 s (measurement 19.12; warm 3 s).
 * `SEKI_CITY_CACHE=off` is a speed-up switch only, the same results without it.
 */
export const gateEnvOf = (g: GateName, env: NodeJS.ProcessEnv): NodeJS.ProcessEnv => {
  const out = gateEnv(env);
  if (g === "code-health" && env.SEKI_CITY_CACHE === undefined) out.SEKI_CITY_CACHE = "off";
  return out;
};

/**
 * The packages of a change for `test:rerun`: `packages/<name>/…` and `tools/<name>/…` among the
 * changed files, in their first order; `hasTests` keeps those with tests to run.
 */
export const packagesOf = (files: readonly string[], hasTests: (dir: string) => boolean): string[] => {
  const names: string[] = [];
  for (const f of files) {
    const m = /^(packages|tools)\/([a-z0-9-]+)\//.exec(f);
    if (m && !names.includes(m[2]!) && hasTests(`${m[1]}/${m[2]}`)) names.push(m[2]!);
  }
  return names;
};

export interface Options {
  /** null: the packages of the change (`packagesOf`). */
  readonly pkgs: readonly string[] | null;
  readonly only: readonly GateName[] | null;
  readonly skip: readonly GateName[];
  readonly out: string | null;
  readonly bg: boolean;
  /** The output directory of a run to wait for. */
  readonly wait: string | null;
  /** Seconds `--wait` waits at most; under the 10 minutes of one call of an agent's shell. */
  readonly timeout: number;
  readonly keepDist: boolean;
  /** `--pelne`: the full suites of the packages (`test:rerun`) too; by default they run in CI only (ADR-0122 P20). */
  readonly full: boolean;
  /** `--bez-ci`: every gate CI runs in place of the author's (`AUTHORS`), for when CI is down; `--pelne` runs them too. */
  readonly noCi: boolean;
}

/** Below the subagent's 5-min prompt cache life, like `czekaj` (analysis 16.12). */
export const WAIT_DEFAULT_S = 240;
/** The longest `--timeout` of `--wait`: a larger one is cut to this (user decision 17.12). */
export const WAIT_MAX_S = 240;

export const USAGE = [
  "użycie: pnpm gates [--pkgs sim,app] [--only a,b | --skip a,b] [--bez-ci | --pelne] [--out <katalog>] [--keep-dist] [--bg]",
  "        pnpm gates --wait <katalog> [--timeout <s>]",
  `bramki: ${GATES.join(", ")}`,
  `domyślnie ${AUTHORS.join(", ")} (testy samej zmiany); resztę liczy CI na PR-ze`,
  "--bez-ci: gdy CI nie działa, wszystko poza test:rerun; --pelne: także pełne testy pakietów",
].join("\n");

const list = (v: string): string[] =>
  v
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

const gateList = (v: string): GateName[] => {
  const names = list(v);
  const wrong = names.filter((n) => !(GATES as readonly string[]).includes(n));
  if (wrong.length > 0) throw new Error(`nieznana bramka: ${wrong.join(", ")}`);
  return names as GateName[];
};

/** The options of argv; throws with a message on a wrong one. */
export const parseArgs = (argv: readonly string[]): Options => {
  let pkgs: string[] | null = null;
  let only: GateName[] | null = null;
  let skip: GateName[] = [];
  let out: string | null = null;
  let wait: string | null = null;
  let timeout = WAIT_DEFAULT_S;
  let bg = false;
  let keepDist = false;
  let full = false;
  let noCi = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!;
    const value = (): string => {
      const v = argv[++i];
      if (v === undefined || v.startsWith("--")) throw new Error(`${a} potrzebuje wartości`);
      return v;
    };
    if (a === "--pkgs") pkgs = list(value());
    else if (a === "--only") only = gateList(value());
    else if (a === "--skip") skip = gateList(value());
    else if (a === "--out") out = value();
    else if (a === "--wait") wait = value();
    else if (a === "--timeout") timeout = Number(value());
    else if (a === "--bg") bg = true;
    else if (a === "--keep-dist") keepDist = true;
    else if (a === "--pelne") full = noCi = true;
    else if (a === "--bez-ci") noCi = true;
    else throw new Error(`nieznana opcja: ${a}`);
  }
  if (!(timeout > 0)) throw new Error("--timeout: liczba sekund większa od 0");
  if (only && skip.length > 0) throw new Error("--only albo --skip, nie oba");
  if (wait && bg) throw new Error("--wait albo --bg, nie oba");
  timeout = Math.min(timeout, WAIT_MAX_S);
  return { pkgs, only, skip, out, bg, wait, timeout, keepDist, full, noCi };
};

/** The notes of the gates left to CI (`report.ts` shows them as they are). */
export const IN_CI = "liczy CI, lokalnie --bez-ci";
export const FULL_IN_CI = "liczy CI, lokalnie --pelne";

/**
 * Why a gate does not run (null: it runs). The author's gates run (`AUTHORS`), the rest with `--bez-ci` or when
 * `--only` names it; `build` also with `--keep-dist`, for the author's e2e. `test:rerun` runs with `--pelne` or
 * `--only` alone (ADR-0122 P20: the full `sim` was 4 local runs and 79 min of 237).
 */
export const skipReason = (g: GateName, o: Pick<Options, "only" | "skip" | "full" | "noCi" | "keepDist">, pkgs: readonly string[]): string | null => {
  if (o.only && !o.only.includes(g)) return "poza --only";
  if (o.skip.includes(g)) return "--skip";
  if (g === "test:rerun" && !o.full && !o.only) return FULL_IN_CI;
  if (!o.only && !o.noCi && !AUTHORS.includes(g) && !(g === "build" && o.keepDist)) return IN_CI;
  if (g === "test:rerun" && pkgs.length === 0) return "brak pakietów (--pkgs)";
  return null;
};
