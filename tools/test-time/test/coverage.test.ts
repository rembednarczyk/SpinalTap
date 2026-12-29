import { globSync } from "node:fs";
import { matchesGlob } from "node:path";
import { describe, expect, it } from "vitest";
import config from "../../../vitest.config.ts";
import { measured, onlyMeasured } from "../src/coverage.ts";

/** Which workers count the coverage (G-2248): those of the projects whose packages the report is about. */

interface Project {
  readonly name: string;
  readonly include: readonly string[];
  readonly exclude?: readonly string[];
  readonly env?: Record<string, string>;
}

const { projects, coverage } = config.test! as unknown as { projects: { test: Project }[]; coverage: { exclude: string[]; thresholds?: Record<string, unknown> } };
const homes = (file: string): Project[] =>
  projects.map((p) => p.test).filter((p) => p.include.some((g) => matchesGlob(file, g)) && !p.exclude?.some((g) => matchesGlob(file, g)));
const FILES = globSync(["packages/*/test/**/*.test.{ts,tsx}", "tools/*/test/**/*.test.ts"]).map((f) => f.split("\\").join("/"));

describe("the coverage's workers", () => {
  const calls: string[] = [];
  const fake = {
    startCoverage: () => void calls.push("start"),
    takeCoverage: () => (calls.push("take"), "file.json"),
    stopCoverage: () => void calls.push("stop"),
    getProvider: () => "provider",
  };
  const all = async (on: boolean): Promise<unknown[]> => {
    calls.length = 0;
    const m = onlyMeasured(fake as never, () => on);
    const options = {} as never;
    const got = [await m.startCoverage?.(options), await m.takeCoverage?.(options), await m.stopCoverage?.(options)];
    return [...got, await m.getProvider()];
  };

  it("count in a measured project and in no other, and every process has the report's provider", async () => {
    expect(await all(true)).toEqual([undefined, "file.json", undefined, "provider"]);
    expect(calls).toEqual(["start", "take", "stop"]);
    expect(await all(false)).toEqual([undefined, undefined, undefined, "provider"]);
    expect(calls).toEqual([]);
  });

  it("are all but those with SEKI_COVERAGE=off", () => {
    expect([measured({}), measured({ SEKI_COVERAGE: "on" }), measured({ SEKI_COVERAGE: "off" })]).toEqual([true, true, false]);
  });

  it("each test file is in one project, and a package in the report has its tests measured", () => {
    expect(FILES.length).toBeGreaterThan(1500);
    const wrong = FILES.flatMap((file) => {
      const [home, ...more] = homes(file);
      if (!home || more.length > 0) return [`${file}: ${[home, ...more].map((p) => p?.name).join(", ")}`];
      const [top, name] = file.split("/");
      const reported = top === "packages" && !coverage.exclude.includes(`packages/${name}/**`);
      return measured(home.env ?? {}) === reported ? [] : [`${file}: ${home.name}`];
    });
    expect(wrong).toEqual([]);
  });
});
