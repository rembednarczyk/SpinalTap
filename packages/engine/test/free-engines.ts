import { EngineStore } from "@babylonjs/core/Engines/engineStore";
import { afterAll, expect, vi } from "vitest";

/**
 * After each test file of the shared project (vitest.config.ts): every engine the file left behind
 * goes, with its scenes, meshes and the model files' vertex data (G-865). Babylon keeps each engine
 * in `EngineStore`, and a worker without isolation runs file after file in one heap: most engine
 * tests make a `NullEngine` and never free it, so one worker running the engine package reached
 * 150 engines and 1.7 GB of heap after a garbage collection and ran out of memory, in whichever
 * file came next (often `model-donors.test.ts`, which loads seven model files).
 *
 * The globals it stubbed come back too: a file that left `serveModels`' `fetch` behind failed every
 * later file of the worker that reads a model from a `data:` address, only in an unlucky order.
 * On CI one still stays now and then (G-2267, never seen on another machine): the log says whether the
 * file began with it or the clean-up did not take it off.
 */
const worker = globalThis as typeof globalThis & { sekiFetch?: typeof fetch; process: { pid: number; stderr: { write(s: string): void } } };
const own = (worker.sekiFetch ??= globalThis.fetch);
const report = (when: string): void => {
  if (globalThis.fetch !== own) worker.process.stderr.write(`[free-engines] ${worker.process.pid} ${expect.getState().testPath?.split("/").pop()}: a stubbed fetch ${when}\n`);
};
report("at its start");
afterAll(() => {
  vi.unstubAllGlobals();
  report("after its clean-up");
  for (const engine of [...EngineStore.Instances]) engine.dispose();
});
