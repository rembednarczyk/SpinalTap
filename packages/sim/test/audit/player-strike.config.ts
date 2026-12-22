import { defineConfig } from "vitest/config";

/**
 * ADR-0136 stage 0's measurement (`player-strike.audit.ts`): a report, not a gate, not part of `pnpm test`.
 * The command and its times are in the audit's head.
 */
export default defineConfig({
  test: {
    include: ["packages/sim/test/audit/player-strike.audit.ts"],
    environment: "node",
    reporters: ["default"],
    isolate: false,
    // A measurement of hundreds of scenes a seed, not a test's time.
    testTimeout: 3_600_000,
    setupFiles: ["tools/osm-import/src/tiles-install.ts", "tools/city-cache/src/setup.ts"],
  },
});
