import { defineConfig } from "vitest/config";

/** `poses.run.ts`, or `plachta.run.ts` when SEKI_PLACHTA names a file, alone: tools that need the engine's modules resolved, not tests of the suite. */
export default defineConfig({ root: import.meta.dirname, test: { include: [process.env.SEKI_PLACHTA ? "plachta.run.ts" : "poses.run.ts"], setupFiles: ["../../../osm-import/src/tiles-install.ts"], maxWorkers: 1 } });
