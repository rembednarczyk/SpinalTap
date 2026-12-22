import { defineConfig } from "vitest/config";

/**
 * The escapes' tests with the escape down the safety map on (ADR-0113 stage 1): the same files,
 * the same thresholds, every simulation made with `fleeDescent` (`flee-descent-on.ts`). Run from
 * the repository's root: `pnpm exec vitest run --config packages/sim/test/audit/flee-descent-on.config.ts`.
 * Not part of `pnpm test`; the stage's measurement is `flee-descent.config.ts`.
 */
const FLEE_TESTS = [
  "flee-wall",
  "flee-facade",
  "flee-far-way",
  "flee-dead-zone",
  "flee-dead-zone-seated",
  "flee-lazy-field",
  "crowd",
  "w3-corridor-steering",
  "barrier-chase-crowd",
  "save-load-crowd-panic",
].map((f) => `packages/sim/test/${f}.test.ts`);

export default defineConfig({
  test: {
    include: FLEE_TESTS,
    environment: "node",
    isolate: false,
    testTimeout: 20_000,
    setupFiles: ["tools/osm-import/src/tiles-install.ts", "tools/city-cache/src/setup.ts", "packages/sim/test/audit/flee-descent-on.ts"],
  },
});
