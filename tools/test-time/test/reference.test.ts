import { describe, expect, it } from "vitest";
import { MIN_GROWTH_RUNS, REFERENCE_RUNS } from "../src/gate.ts";
import { candidates, type MainRun, pickRuns } from "../src/reference.ts";

/**
 * The reference of the time gate (ADR-0083, `reference.ts`) on the runs of main CI listed for the
 * run of 8e40ed0d (#1446, run 47624110744, 6.12): the 100 finished runs of `ci.yml` on main before
 * it, newest first, as `<run id> <sha> <event> <conclusion> <unit-times-* artifacts>` (from the API,
 * 6.12). 37 docs merges (green, no times) followed the last green run of code (65924e61, run
 * 47513024396); the code merges in between were red, with the times of their passing shards.
 */
const RUNS_BEFORE_8E40 = [
  "47622464841 ea73bcd push success 0",
  "47619636213 f0aff7a push success 0",
  "47616065718 f109af2 push success 0",
  "47615974666 13fcc62 push failure 3",
  "47611173629 ed762fd push success 0",
  "47611130665 843234e push failure 4",
  "47603898865 629cde8 push success 0",
  "47603873439 e02fc64 push failure 3",
  "47603235170 90239a3 push success 0",
  "47603173659 836fb28 push failure 4",
  "47595747319 4ce11a0 push failure 4",
  "47594349391 537fe7c push success 0",
  "47593713894 de5ca33 push success 0",
  "47593159360 43e9be1 push success 0",
  "47593125078 382e738 push success 0",
  "47593110846 fc2f007 push failure 3",
  "47590654611 be151bc push success 0",
  "47590458970 31b7942 push failure 4",
  "47589897934 a155b16 push success 0",
  "47589100580 396c857 push success 0",
  "47588590701 6df0845 push success 0",
  "47588404303 d18ea20 push success 0",
  "47588361525 a87d70c push failure 4",
  "47588078356 0fe96b4 push success 0",
  "47587933649 a3c28c1 push success 0",
  "47587850612 b522cd1 push success 0",
  "47587793778 1f66118 push success 0",
  "47587677549 6340c4d push success 0",
  "47587079209 48f379f push failure 3",
  "47581800799 f652c24 push success 0",
  "47579192067 ccacac9 push failure 4",
  "47575690449 595c402 push success 0",
  "47572229981 41de52b push failure 4",
  "47568991965 5f68179 push success 0",
  "47568950437 01d2fb0 push failure 4",
  "47564502818 178ecae push success 0",
  "47564436469 0eae3a2 push failure 4",
  "47559342693 b1b5727 push failure 4",
  "47551469556 9360c0a push success 0",
  "47551382894 53b8b4c push failure 4",
  "47544953264 f9cb037 push success 0",
  "47544922722 d8776b3 push failure 4",
  "47539930442 a752ddd push failure 4",
  "47539681910 54cc1f7 push success 0",
  "47539575884 e8b6df3 push failure 3",
  "47535420956 f706863 push success 0",
  "47535277710 6b72564 push success 0",
  "47535251831 5fd8847 push failure 4",
  "47531691512 adfba72 push success 0",
  "47529900332 2c92f4b push failure 4",
  "47529230653 cf3670c push success 0",
  "47529159519 379418c push failure 4",
  "47524288497 e74b2ad push success 0",
  "47521499944 1734177 push success 0",
  "47521002665 51df03c push success 0",
  "47520329811 61d5d97 push success 0",
  "47513024396 65924e6 push success 4",
  "47512075451 5724777 push success 0",
  "47512046062 b7d0edc push failure 4",
  "47511779641 d6632de push success 0",
  "47511128178 540ff62 push success 0",
  "47510929699 ad766ae schedule failure 4",
  "47510806696 ad766ae push success 0",
  "47505092497 a375d75 push success 0",
  "47502084370 6df1172 push success 4",
  "47492772608 c6d2c6b push success 0",
  "47492719961 8ceb6e6 push success 4",
  "47487889873 225377d push success 0",
  "47487847430 a6bcd7e push failure 4",
  "47475909192 3151d85 push success 4",
  "47469216624 2596cc2 push failure 4",
  "47464807058 8032722 push success 4",
  "47462889365 bd87c8d push success 0",
  "47453346708 5962bfb push success 0",
  "47449857024 dc30d35 push failure 4",
  "47446610273 ee50c05 push success 0",
  "47442270478 c181616 push success 0",
  "47440678193 c849700 push failure 4",
  "47439090831 40125a4 push success 0",
  "47431914770 1b7f846 push success 0",
  "47431825472 945d951 push success 4",
  "47430526920 72d9381 push success 0",
  "47413895137 1868e0c push success 4",
  "47409843713 16db814 push success 0",
  "47405925547 0ca51b4 push success 0",
  "47405850416 cc3de20 push success 4",
  "47405827389 a3d51f7 push success 4",
  "47404530129 974386f push success 0",
  "47398501306 aed248e push success 0",
  "47388720001 47325e8 push failure 4",
  "47381580096 c1cab8d push success 0",
  "47381327987 71166b4 push success 0",
  "47363573185 c24e31f push success 0",
  "47363372997 ac6451b push failure 4",
  "47359979781 bb4f71c push success 0",
  "47358028070 b31cae5 push success 0",
  "47357894597 6f102bb push failure 4",
  "47342997277 6df7405 push success 4",
  "47326975036 1e5e5cf push success 0",
  "47318174529 2224071 push success 4",
];

const parse = (line: string): MainRun & { readonly times: number } => {
  const [id, sha, event, conclusion, times] = line.split(" ");
  return { id: Number(id), sha: sha!, event: event!, status: "completed", conclusion: conclusion!, times: Number(times) };
};
const RUNS = RUNS_BEFORE_8E40.map(parse);
const hasTimes = (r: MainRun): boolean => (RUNS.find((x) => x.id === r.id)?.times ?? 0) > 0;
const shas = (runs: readonly MainRun[]): string[] => runs.map((r) => r.sha);

describe("the runs of main the time gate compares with (ADR-0083, 6.12)", () => {
  it("finds five runs with times before 8e40ed0d, where the green runs among the last 30 had none", async () => {
    // The rule until 6.12 (`ci.yml`: `gh run list --event push --status success --limit 30`).
    const green = RUNS.filter((r) => r.event === "push" && r.conclusion === "success").slice(0, 30);
    expect(await pickRuns(green, hasTimes, REFERENCE_RUNS)).toEqual([]);
    const found = await pickRuns(candidates(RUNS, 47624110744), hasTimes, REFERENCE_RUNS);
    expect(shas(found)).toEqual(["13fcc62", "843234e", "e02fc64", "836fb28", "4ce11a0"]);
    // Enough for the shards' pace, which the limits are scaled by (`gate.ts`).
    expect(found.length).toBeGreaterThanOrEqual(MIN_GROWTH_RUNS);
  });

  it("takes the nightly run and red runs, not a pull request's, a run by hand, an unfinished run or the run asking", () => {
    const run = (id: number, event: string, status = "completed", conclusion: string | null = "failure"): MainRun => ({ id, sha: `s${id}`, event, status, conclusion });
    const runs = [run(9, "push", "in_progress", null), run(8, "push"), run(7, "pull_request"), run(6, "workflow_dispatch"), run(5, "schedule"), run(4, "push", "completed", "success"), run(3, "push", "completed", "cancelled")];
    expect(candidates(runs, 8).map((r) => r.id)).toEqual([5, 4, 3]);
  });

  it("numbers the runs it found, not the runs it tried, and stops at the count", async () => {
    const tried: [number, number][] = [];
    const runs = [1, 2, 3, 4, 5, 6].map((id): MainRun => ({ id, sha: `s${id}`, event: "push", status: "completed", conclusion: "success" }));
    const found = await pickRuns(
      runs,
      (r, n) => {
        tried.push([r.id, n]);
        return r.id % 2 === 0;
      },
      2,
    );
    expect(found.map((r) => r.id)).toEqual([2, 4]);
    expect(tried).toEqual([
      [1, 1],
      [2, 1],
      [3, 2],
      [4, 2],
    ]);
  });
});
