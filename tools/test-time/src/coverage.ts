import v8 from "@vitest/coverage-v8";

/**
 * Vitest's V8 coverage, but only in the workers of the projects whose tests the thresholds are about
 * (`vitest.config.ts`, G-2248). V8's precise coverage counts every block and inlines nothing, so a test
 * under it takes about twice as long (29.12, `arm-clip.test.ts` on one machine: 124 s without, 260 s
 * with). The tests of the engine, the app and the tools paid that in every full run for a report that
 * leaves the engine, the app and the tools out. A worker of a project with `SEKI_COVERAGE=off` in its
 * `env` counts nothing; the thresholds stay, met by the tests of the measured packages alone.
 */
export const measured = (env: Readonly<Record<string, string | undefined>> = process.env): boolean => env["SEKI_COVERAGE"] !== "off";

type Module = typeof v8;

/** `module` in a measured worker, nothing in another; the merge and the report are `module`'s own in every process. */
export const onlyMeasured = (module: Module, on: () => boolean = measured): Module => ({
  startCoverage: async (options) => (on() ? module.startCoverage?.(options) : undefined),
  takeCoverage: async (options) => (on() ? module.takeCoverage?.(options) : undefined),
  stopCoverage: async (options) => (on() ? module.stopCoverage?.(options) : undefined),
  getProvider: () => module.getProvider(),
}) as Module;

export default onlyMeasured(v8);
