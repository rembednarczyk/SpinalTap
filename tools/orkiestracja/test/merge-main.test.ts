import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { git, HERE, run, write } from "./pomoc.ts";
import { cleanup, fixture, mainCommit } from "./repo.ts";

/** `pnpm merge:main` where git refuses the merge, before any recomputing of the map (the throwaway repository has none). */

const MERGE_MAIN = join(HERE, "..", "..", "merge-main.sh");

afterEach(cleanup);

describe("merge-main.sh", () => {
  it("fails with git's own words when git refuses the merge with no file in conflict, and pushes nothing (G-1908)", () => {
    const fx = fixture();
    mainCommit(fx, "nowy.txt", "main\n");
    write(join(fx.wt, "nowy.txt"), "nieśledzony\n");
    const before = git(fx.wt, "rev-parse", "HEAD");
    const r = run("bash", [MERGE_MAIN, "--push"], fx.wt, fx.env);
    expect(r.status).toBe(1);
    expect(r.stderr).toContain("merge:main: git odmówił scalenia, main nie wszedł:");
    expect(r.stderr).toContain("nowy.txt");
    expect(r.stdout).not.toContain("scalona");
    expect(git(fx.wt, "rev-parse", "HEAD")).toBe(before);
    expect(run("git", ["rev-parse", "-q", "--verify", "refs/heads/feat/x"], fx.origin).status).not.toBe(0);
  });

  it("still names the files of a conflict outside the map's tables and takes the merge back", () => {
    const fx = fixture();
    mainCommit(fx, "wspolny.txt", "main 2\n");
    write(join(fx.wt, "wspolny.txt"), "gałąź\n");
    git(fx.wt, "commit", "-q", "-am", "feat: wspólny");
    const r = run("bash", [MERGE_MAIN], fx.wt, fx.env);
    expect(r.status).toBe(1);
    expect(r.stderr).toContain("konflikty poza tablicami, rozwiąż ręcznie:\n  wspolny.txt");
    expect(run("git", ["rev-parse", "-q", "--verify", "MERGE_HEAD"], fx.wt).status).not.toBe(0);
  });
});
