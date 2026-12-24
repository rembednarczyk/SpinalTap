import { defineConfig } from "vitest/config";

/** `poses.run.ts` alone: a tool that needs the engine's modules resolved, not a test of the suite. */
export default defineConfig({ root: import.meta.dirname, test: { include: ["poses.run.ts"], setupFiles: ["../../../osm-import/src/tiles-install.ts"], maxWorkers: 1 } });
