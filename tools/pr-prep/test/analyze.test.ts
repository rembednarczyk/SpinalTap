import { describe, expect, it } from "vitest";
import { against, globToRegExp, guardedIn, summaryLine } from "../src/analyze.ts";

describe("pr:prep's analysis", () => {
  it("matches the guarded files by glob", () => {
    expect(globToRegExp("packages/sim/src/content/lublin/*.generated.ts").test("packages/sim/src/content/lublin/podzamcze.generated.ts")).toBe(true);
    expect(globToRegExp("packages/sim/src/content/lublin/*.generated.ts").test("packages/sim/src/content/lublin/x/y.generated.ts")).toBe(false);
    expect(globToRegExp("e2e/__snapshots__/**").test("e2e/__snapshots__/npr-perf.spec.ts/reference-m0.png")).toBe(true);
    expect(globToRegExp("packages/*/src/**").test("packages/ui/src/hud/hud.tsx")).toBe(true);
    expect(guardedIn(["packages/sim/test/determinism.test.ts", "tools/glitch-scan/test/glitch-baseline.json", "README.md"])).toEqual({
      determinism: ["packages/sim/test/determinism.test.ts"],
      "glitch-baseline": ["tools/glitch-scan/test/glitch-baseline.json"],
    });
  });

  it("asks for CI again after a branch sharing a file or feeding a golden the other changes", () => {
    const mine = ["packages/engine/test/map-ground-golden.test.ts", "packages/engine/src/renderer/mapcity/ground-plan.ts"];
    expect(against(mine, "docs", ["docs/backlog.md"])).toEqual({ branch: "docs", shared: [], rerun: false, why: [] });
    // The ground golden lies on its own floor (ADR-0088): the map's tables do not feed it, the ground's rules do.
    expect(against(mine, "import", ["packages/app/public/map/2_1.chunks.json"]).rerun).toBe(false);
    const rules = against(mine, "rules", ["packages/engine/src/renderer/mapcity/cell-ground.ts"]);
    expect(rules.rerun).toBe(true);
    expect(rules.why).toContain("map-ground-golden: ta gałąź go zmienia, tamta jego wejścia");
    // Not a golden of mine, but theirs: their ground-cut moves with my renderer's change.
    expect(against(mine, "cut", ["packages/engine/test/ground-cut.test.ts"]).why).toContain("ground-cut: tamta gałąź go zmienia, ta jego wejścia");
    expect(against(mine, "same", ["packages/engine/src/renderer/mapcity/ground-plan.ts"]).shared).toEqual(["packages/engine/src/renderer/mapcity/ground-plan.ts"]);
  });

  it("counts the furniture's plan among the map tables' inputs", () => {
    // The map tables are the map tiles since ADR-0114 E1a.
    const tables = ["packages/app/public/map/2_1.props.json"];
    const plan = against(tables, "plan", ["docs/world/lublin-props.todo.json"]);
    expect(plan.rerun).toBe(true);
    expect(plan.why).toContain("lublin-tables: ta gałąź go zmienia, tamta jego wejścia");
    expect(against(tables, "docs", ["docs/world/README.md"]).rerun).toBe(false);
    // A tile feeds the city's ground cut.
    expect(against(["packages/engine/test/ground-cut.test.ts"], "tiles", ["packages/app/public/map/index.json"]).why).toContain("ground-cut: ta gałąź go zmienia, tamta jego wejścia");
  });

  it("says it in one line", () => {
    const line = summaryLine({
      branch: "b",
      sha: "0123456789abcdef0123456789abcdef01234567",
      clean: false,
      conflicts: ["a.ts", "b.ts"],
      ahead: 3,
      behind: 1,
      guarded: { determinism: ["packages/sim/test/determinism.test.ts"] },
      others: [{ branch: "o", shared: ["a.ts"], rerun: true, why: ["wspólne pliki: 1"] }],
    });
    expect(line).toBe(
      "b 0123456789abcdef0123456789abcdef01234567 | KONFLIKT z origin/main (2: a.ts, b.ts) | +3/-1 wobec main | wygenerowane -, złote determinism, bazy - | wspólne pliki: o (1) | ponów CI po scaleniu: o",
    );
  });
});
