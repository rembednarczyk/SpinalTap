import { describe, expect, it } from "vitest";
import { type Api, onBase, testedRun, timesOfMain } from "../src/tested.ts";

/**
 * The run that times a merge which ran nothing again (`tested.ts`, G-2197), on what the API gave on
 * 29.12 for 8ea14899 (#2166): merged onto 283d1550, tested there by run 52395332040.
 */
const SHA = "8ea14899e";
const BASE = "283d15506099f7f5cf97cb8fc5c23ceb5fbb8e1f";
const TITLE = "fix(app): błąd w klatce nie zatrzymuje gry (#2166)";

const api = (over: Readonly<Record<string, string>> = {}): Api & { readonly asked: string[] } => {
  const answers: Record<string, string> = {
    [`repos/o/r/commits/${SHA}/pulls`]: "3391394c\n",
    [`repos/o/r/commits/${SHA}`]: `${BASE}\n`,
    "repos/o/r/actions/workflows/ci.yml/runs?event=pull_request&head_sha=3391394c&status=success&per_page=50": JSON.stringify([
      { id: 3, title: `${TITLE} on base 103be4ef` },
      { id: 2, title: `${TITLE} on base ${BASE}` },
      { id: 1, title: `${TITLE} on base ${BASE}` },
    ]),
    "repos/o/r/actions/runs/2/artifacts?name=ci-full-run": "1\n",
    "repos/o/r/actions/runs/1/artifacts?name=ci-full-run": "1\n",
    ...over,
  };
  const asked: string[] = [];
  return Object.assign(
    async (path: string) => {
      asked.push(path);
      const answer = answers[path];
      if (answer === undefined) throw new Error(`asked for ${path}`);
      return answer;
    },
    { asked },
  );
};

describe("the pull request's run that stands for a merge", () => {
  it("is the newest full one on the main before the merge", async () => {
    expect(await testedRun(api(), "o/r", SHA)).toBe(2);
    expect(await testedRun(api({ "repos/o/r/actions/runs/2/artifacts?name=ci-full-run": "0\n" }), "o/r", SHA)).toBe(1);
  });

  it("is none on another base, light alone, of no pull request or of a commit without a parent", async () => {
    const light = { "repos/o/r/actions/runs/2/artifacts?name=ci-full-run": "0", "repos/o/r/actions/runs/1/artifacts?name=ci-full-run": "0" };
    expect(await testedRun(api(light), "o/r", SHA)).toBeNull();
    expect(await testedRun(api({ [`repos/o/r/commits/${SHA}`]: "ead08eca" }), "o/r", SHA)).toBeNull();
    for (const path of [`repos/o/r/commits/${SHA}/pulls`, `repos/o/r/commits/${SHA}`]) {
      const a = api({ [path]: "\n" });
      expect(await testedRun(a, "o/r", SHA), path).toBeNull();
      expect(a.asked, path).toHaveLength(2);
    }
  });

  it("is told by the whole base at the end of the title", () => {
    expect(onBase([{ id: 1, title: `fix on base ${BASE} of old (#1) on base abc` }, { id: 2, title: `x on base ${BASE}` }], BASE)).toEqual([2]);
    expect(onBase([{ id: 1, title: "x on base " }], "")).toEqual([]);
  });
});

describe("the times of a run of main", () => {
  const times = (at: Readonly<Record<number, string>>) => async (id: number) => at[id] ?? null;
  const push = { id: 9, sha: SHA, event: "push" };

  it("are its own, and no pull request is asked for", async () => {
    const none = async (): Promise<number | null> => {
      throw new Error("asked");
    };
    expect(await timesOfMain(push, times({ 9: "own", 2: "tested" }), none)).toBe("own");
  });

  it("are its pull request's when it ran nothing again; none when neither has any or the API fails", async () => {
    expect(await timesOfMain(push, times({ 2: "tested" }), async () => 2)).toBe("tested");
    expect(await timesOfMain(push, times({}), async () => 2)).toBeNull();
    expect(await timesOfMain(push, times({ 2: "tested" }), async () => null)).toBeNull();
    expect(await timesOfMain(push, times({ 2: "tested" }), () => Promise.reject(new Error("403")))).toBeNull();
  });

  it("of the nightly run are only its own", async () => {
    expect(await timesOfMain({ ...push, event: "schedule" }, times({ 2: "tested" }), async () => 2)).toBeNull();
  });
});
