import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { git, HERE, run, write } from "./pomoc.ts";
import { cleanup, fixture, mainCommit } from "./repo.ts";

/**
 * `pnpm merge:main` on the throwaway repository: git refusing the merge, before any recomputing, and the way the
 * script goes on after a red check, with the map's steps and the checks replaced by a stub that logs each one.
 */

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

  it("runs the recomputing and the checks again after a red scan, and answers \"ma już\" only once they passed (G-1915)", () => {
    const fx = fixture();
    const log = join(fx.root, "kroki.txt");
    const red = join(fx.root, "skan-czerwony");
    mainCommit(fx, "tools/heavy.sh", `echo "$*" >> "${log}"\ncase "$*" in *vitest*) [ ! -e "${red}" ] ;; esac\n`);
    mainCommit(fx, "tools/bake-fixpoint.sh", "exit 0\n");
    const content = "packages/sim/src/content";
    for (const f of ["scene-blocks", "metro-ground", "crowd-reach", "off-tile-counts", "nav-ground", "actor-reach"]) mainCommit(fx, `${content}/${f}.generated.ts`, "export {};\n");
    mainCommit(fx, "packages/engine/src/renderer/mapcity/skyline-landmarks.generated.ts", "export {};\n");
    mainCommit(fx, "packages/app/src/a.generated.ts", "export {};\n");
    mainCommit(fx, "packages/app/public/map/index.json", "{}\n");
    mainCommit(fx, `${content}/lublin/a.ts`, "export {};\n");
    const merge = (): ReturnType<typeof run> => run("bash", [MERGE_MAIN], fx.wt, fx.env);
    const scans = (): number => readFileSync(log, "utf8").split("\n").filter((l) => l.includes("glitch-scan")).length;

    writeFileSync(red, "");
    const first = merge();
    expect(first.status, first.stderr).toBe(1);
    expect(first.stderr).toContain("skan glitchy czerwony");
    const again = merge();
    expect(again.status, again.stderr).toBe(1);
    expect(again.stdout).toContain("poprzednie sprawdzenia nie przeszły");
    expect(scans()).toBe(2);

    rmSync(red);
    const green = merge();
    expect(green.status, green.stderr).toBe(0);
    expect(green.stdout).toContain("hashes:check i skan zielone");
    expect(scans()).toBe(3);
    const done = merge();
    expect(done.stdout.trim()).toBe("merge:main: feat/x ma już origin/main");
    expect(scans()).toBe(3);
  });
});
