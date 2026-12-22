import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { BAKED_TABLES } from "../../map-przelicz/src/tables.ts";
import { git, HERE, run } from "./pomoc.ts";
import { cleanup, fixture, mainCommit } from "./repo.ts";

const MERGE_MAIN = join(HERE, "..", "..", "merge-main.sh");

afterEach(cleanup);

/** `pnpm merge:main` over a repository with a file for every entry of the baked tables, its bake a stub that rewrites them all. */
describe("merge-main.sh and the baked tables (G-1906)", () => {
  it("commits every table the bake rewrote, and no other file", () => {
    const fx = fixture();
    const tables = BAKED_TABLES.map((e) => (e.endsWith(".ts") ? e.replace("*", "a") : `${e}/a.json`));
    for (const t of tables) mainCommit(fx, t, "old\n");
    mainCommit(fx, "tools/heavy.sh", "exit 0\n");
    mainCommit(fx, "tools/bake-fixpoint.sh", `for f in ${tables.join(" ")} obok.txt; do echo new > "$f"; done\n`);
    const r = run("bash", [MERGE_MAIN], fx.wt, fx.env);
    expect(r.status, r.stderr).toBe(0);
    expect(r.stdout).toContain("tablice przeliczone");
    for (const t of tables) expect(git(fx.wt, "show", `HEAD:${t}`), t).toBe("new");
    expect(git(fx.wt, "status", "--porcelain")).toBe("?? obok.txt");
  });
});
