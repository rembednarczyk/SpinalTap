import { defineConfig } from "vitest/config";

/** Three files in one worker without isolation, as the project `shared-plain`; run by `runner.test.ts`. */
export default defineConfig({
  test: { root: import.meta.dirname, include: ["*.case.ts"], isolate: false, maxWorkers: 1, setupFiles: ["setup.ts"], runner: "../../../src/runner.ts" },
});
