import { defineConfig } from "vitest/config";

/**
 * ADR-0113 stage 1's measurement (`flee-descent.audit.ts`): every scene of the escapes with the
 * descent off and on, a table to the console. A report, not a gate: not part of `pnpm test`.
 * Run from the repository's root: `pnpm exec vitest run --config packages/sim/test/audit/flee-descent.config.ts`.
 */
export default defineConfig({
  test: {
    include: ["packages/sim/test/audit/flee-descent.audit.ts"],
    environment: "node",
    isolate: false,
    // A measurement of whole scenes twice over, not a test's time.
    testTimeout: 600_000,
    setupFiles: ["tools/osm-import/src/tiles-install.ts", "tools/city-cache/src/setup.ts"],
  },
});
