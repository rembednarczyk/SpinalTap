import { configDefaults, defineConfig } from "vitest/config";
import TimeSequencer from "./tools/test-time/src/sequencer.ts";

// G-376: CI runs the suite in shards (`--shard`, blob reports) and checks the thresholds once,
// on the merged coverage (`--merge-reports`). A shard covers only part of the code, so it
// skips the thresholds; locally and in the merge they apply as before.
const shard = process.env.VITEST_COVERAGE_SHARD === "1";
const merge = process.argv.some((arg) => arg.startsWith("--merge-reports"));

// Without isolation a worker keeps its module cache from file to file: the city tables
// (`content/lublin/*.generated.ts`) are evaluated once a worker, not again for every file, which
// cost 5-6 s a file under coverage (docs/plany/czas-testow.md). Only for packages whose tests
// leave nothing behind for the next file, checked by shuffled runs; Vitest still restores mocks
// between files. The rest, and any new package, stays isolated: ui and app (jsdom, React) and
// narrative (its `vi.mock` of inkjs counts compilations that a shared worker's cache already holds).
// ADR-0114 E1a: Lublin's map tiles from the disk before any file loads the city (`tile-slot.ts`).
const TILES = "tools/osm-import/src/tiles-install.ts";

const testsOf = (...packages: string[]): string[] => packages.map((p) => `packages/${p}/test/**/*.test.{ts,tsx}`);

// G-2248: the coverage counts what the tests of the measured packages run (core, sim, persistence, ui,
// narrative and any new one). The engine's, the app's and the tools' own code is not in the report, and
// V8's coverage doubles the time of a test, so their projects run without it (`tools/test-time/src/coverage.ts`).
const SHARED = testsOf("core", "sim", "persistence");
const SHARED_PLAIN = testsOf("engine");
const APP = testsOf("app");
const PLAIN = { SEKI_COVERAGE: "off" };
const SHARED_SETUP = {
  isolate: false,
  // Vitest's own runner, but the setup files run before every file under `vitest related` too (G-2267).
  runner: "./tools/test-time/src/runner.ts",
  setupFiles: [TILES, "tools/city-cache/src/setup.ts", "packages/engine/test/free-engines.ts"],
  globalSetup: ["tools/city-cache/src/warm-city.ts"],
};

export default defineConfig({
  test: {
    projects: [
      // ADR-0083 step 3: the steering's rasters and fields made once a worker and shared by its
      // simulations (`tools/city-cache`); the same results without it (`SEKI_CITY_CACHE=off`). Only
      // here: an isolated file would load the simulation for it alone (ui), and keep it to itself.
      // A shared worker also keeps what a file leaves in Babylon's EngineStore: freed after each file (G-865).
      // The generated city's cache made before the tests (`warm-city.ts`, 26.11): no test pays its cold build to the time gate.
      { extends: true, test: { name: "shared", include: SHARED, ...SHARED_SETUP } },
      { extends: true, test: { name: "shared-plain", include: [...SHARED_PLAIN, "tools/*/test/**/*.test.ts"], env: PLAIN, ...SHARED_SETUP } },
      { extends: true, test: { name: "isolated", setupFiles: [TILES], include: ["packages/*/test/**/*.test.{ts,tsx}"], exclude: [...configDefaults.exclude, ...SHARED, ...SHARED_PLAIN, ...APP] } },
      { extends: true, test: { name: "isolated-plain", setupFiles: [TILES], include: APP, env: PLAIN } },
    ],
    environment: "node",
    // ADR-0109: `--shard` splits the files by their recorded times (LPT, `tools/test-time/data/file-times.json`,
    // `pnpm test-time:refresh`), not by a hash of the path; inside a shard each project starts with its longest file (G-2248), the rest stay in Vitest's order.
    // No times file: Vitest's own split.
    sequence: { sequencer: TimeSequencer },
    // The app and sim loop tests play whole acts and contracts: well under a second on a free
    // machine, but past the default 5 s when other test runs share the CPU. A real hang still fails.
    testTimeout: 20_000,
    // Workers: Vitest's default, unless `VITEST_MAX_WORKERS` caps them (an agent on a shared
    // machine; Vitest reads it itself, over `--maxWorkers`). CI leaves it unset. tools/test-rerun.
    coverage: {
      // Merging runs no test, and the reports leave Vitest an empty copy of every module they name, our provider too
      // (`deserializeEnvironmentModuleGraph`: "was not the default export"): the plain one reads the same coverage (G-2248).
      ...(merge ? { provider: "v8" as const } : { provider: "custom" as const, customProviderModule: "tools/test-time/src/coverage.ts" }),
      include: ["packages/*/src/**/*.{ts,tsx}"],
      exclude: ["packages/engine/**", "packages/app/**", "**/index.ts"],
      reporter: ["text-summary", "json-summary", "html"],
      reportsDirectory: "reports/coverage",
      thresholds: shard ? undefined : {
        "packages/core/src/**": { statements: 95, branches: 90, functions: 95, lines: 95 },
        // Items are pure rules with many edge cases (plan E1): every branch is tested.
        "packages/core/src/items/**": { statements: 100, branches: 100, functions: 100, lines: 100 },
        "packages/sim/src/**": { statements: 85, branches: 75, functions: 85, lines: 85 },
        "packages/persistence/src/**": { statements: 85, branches: 80, functions: 85, lines: 85 },
      },
    },
  },
});
