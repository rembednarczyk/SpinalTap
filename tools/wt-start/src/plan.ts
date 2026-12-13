/**
 * What `pnpm wt:start` does with the branch, decided from the repository's state alone (ADR-0122
 * P13): stay, switch to the local branch, create it, or refuse. It never moves a branch that
 * exists: a local branch on another commit than expected is a refusal (code 3), and a branch
 * checked out in another worktree too (code 2), since switching there is that worktree's business.
 */

export interface RepoState {
  /** The work branch. */
  readonly branch: string;
  /** The commit the branch should be on: `origin/<branch>` when it is on origin, else the base. */
  readonly expected: string;
  /** Where `expected` comes from, for the messages (`origin/feat/x`, `origin/main`). */
  readonly expectedFrom: string;
  /** The local branch's commit, null when there is none. */
  readonly local: string | null;
  /** The branch checked out here, null when HEAD is detached. */
  readonly current: string | null;
  /** The path of another worktree that has the branch checked out, null when none. */
  readonly takenBy: string | null;
  /** Uncommitted changes here (`git status --porcelain` lines). */
  readonly dirty: readonly string[];
}

export type Plan =
  | { readonly kind: "stay" }
  | { readonly kind: "switch" }
  | { readonly kind: "create"; readonly from: string }
  | { readonly kind: "refuse"; readonly code: 2 | 3; readonly lines: readonly string[] };

const DIRTY_SHOWN = 10;

type Refusal = Extract<Plan, { kind: "refuse" }>;

/** The refusals known before any network call: a dirty tree, the branch taken by another worktree. */
export const refusalBefore = (s: Pick<RepoState, "branch" | "takenBy" | "dirty">): Refusal | null => {
  if (s.dirty.length > 0) {
    const more = s.dirty.length > DIRTY_SHOWN ? [`  … i ${s.dirty.length - DIRTY_SHOWN} więcej`] : [];
    return { kind: "refuse", code: 2, lines: [`wt: brudne drzewo (${s.dirty.length} zmian), nic nie przełączam; zatwierdź albo usuń zmiany:`, ...s.dirty.slice(0, DIRTY_SHOWN).map((l) => `  ${l}`), ...more] };
  }
  if (s.takenBy !== null) return { kind: "refuse", code: 2, lines: [`wt: gałąź ${s.branch} jest wybrana w innym worktree: ${s.takenBy}; nic nie przełączam`] };
  return null;
};

export const planFor = (s: RepoState): Plan => {
  const before = refusalBefore(s);
  if (before) return before;
  if (s.local === null) return { kind: "create", from: s.expected };
  if (s.local !== s.expected) {
    return {
      kind: "refuse",
      code: 3,
      lines: [`wt: gałąź ${s.branch} istnieje lokalnie na innym commicie, nic nie przełączam`, `  lokalnie     ${s.local}`, `  oczekiwany   ${s.expected} (${s.expectedFrom})`],
    };
  }
  return s.current === s.branch ? { kind: "stay" } : { kind: "switch" };
};

/** `git worktree list --porcelain`: each worktree's path and checked-out branch (null when detached or bare). */
export const parseWorktrees = (porcelain: string): { path: string; branch: string | null }[] =>
  porcelain
    .split(/\n\s*\n/)
    .map((block) => block.split("\n"))
    .filter((lines) => lines[0]?.startsWith("worktree "))
    .map((lines) => {
      const b = lines.find((l) => l.startsWith("branch "));
      return { path: lines[0]!.slice("worktree ".length), branch: b ? b.slice("branch ".length).replace(/^refs\/heads\//, "") : null };
    });

/** The offline install failed for want of packages in the store: worth one more try online. */
export const needsOnline = (log: string): boolean => /ERR_PNPM_NO_OFFLINE_(TARBALL|META)/.test(log);

export interface Outcome {
  readonly branch: string;
  readonly sha: string;
  readonly ok: boolean;
  readonly code: number | null;
  readonly seconds: number;
  readonly online: boolean;
  readonly load: number;
}

/** The one line of the result: `wt: feat/x od 1a2b3c4d install ok (12 s) load 2.1`. */
export const resultLine = (o: Outcome): string => {
  const how = o.online ? ", bez --offline" : "";
  const install = o.ok ? `install ok (${o.seconds} s${how})` : `install BŁĄD kod ${o.code ?? "sygnał"} (${o.seconds} s${how})`;
  return `wt: ${o.branch} od ${o.sha.slice(0, 8)} ${install} load ${o.load.toFixed(1)}`;
};
