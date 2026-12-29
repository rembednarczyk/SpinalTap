/**
 * The pull request's run that stands for a merge to main. A merge whose pull request passed a full CI
 * run on the very same base runs nothing again (`ci.yml`, step `tested`), so its run on main holds no
 * unit times: the pull request's holds them, of the same code. Without it (G-2197) main's newest
 * times on 29.12 were those of ed805b2, seven merges of code back, and the tests of those seven
 * passed for new ones, with a new test's half of the limit: one of #2162 stopped #2169, one of #2166 #2170.
 */

/** Asks the API for `path` and gives what the jq filter leaves of it. */
export type Api = (path: string, jq: string) => Promise<string>;

/** A finished run of `ci.yml` by its display title, which ends with the base it tested (`run-name`). */
export interface TitledRun {
  readonly id: number;
  readonly title: string;
}

/** Those run on that very base, in their order. */
export const onBase = (runs: readonly TitledRun[], base: string): number[] => (base ? runs.filter((r) => r.title.endsWith(` on base ${base}`)).map((r) => r.id) : []);

/** The full green run of the pull request merged as `sha` on the main before it; null when there is none (the merge then ran its own). */
export const testedRun = async (api: Api, repo: string, sha: string): Promise<number | null> => {
  const [head, base] = (await Promise.all([api(`repos/${repo}/commits/${sha}/pulls`, "[.[] | select(.merged_at != null)][0].head.sha // empty"), api(`repos/${repo}/commits/${sha}`, ".parents[0].sha // empty")])).map((s) => s.trim());
  if (!head || !base) return null;
  const runs = JSON.parse(await api(`repos/${repo}/actions/workflows/ci.yml/runs?event=pull_request&head_sha=${head}&status=success&per_page=50`, "[.workflow_runs[] | {id, title: .display_title}]")) as TitledRun[];
  // A light run timed the related tests alone: no reference for the rest.
  for (const id of onBase(runs, base)) if (Number(await api(`repos/${repo}/actions/runs/${id}/artifacts?name=ci-full-run`, ".total_count")) > 0) return id;
  return null;
};

/** The run's own times, or those of the pull request's run that stands for it: what `fetch` gives, `null` for none in either. */
export const timesOfMain = async <T>(run: { readonly id: number; readonly sha: string; readonly event: string }, fetch: (id: number) => Promise<T | null>, tested: (sha: string) => Promise<number | null>): Promise<T | null> => {
  const own = await fetch(run.id);
  if (own !== null || run.event !== "push") return own;
  const id = await tested(run.sha).catch(() => null);
  return id === null ? null : fetch(id);
};
