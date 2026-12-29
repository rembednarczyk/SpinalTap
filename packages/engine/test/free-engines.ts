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
 * It happened once more with that in place (CI of #2201, `fpp-sight-clear`), and no run here showed whose
 * it was: so the worker's own `fetch` is also put back before each file, and the log names the file before.
 */
const worker = globalThis as typeof globalThis & { sekiWorker?: { readonly fetch: typeof fetch; last: string } };
const kept = (worker.sekiWorker ??= { fetch: globalThis.fetch, last: "" });
vi.unstubAllGlobals();
if (globalThis.fetch !== kept.fetch) {
  console.error(`[free-engines] ${kept.last} left its own fetch behind`);
  globalThis.fetch = kept.fetch;
}

afterAll(() => {
  kept.last = expect.getState().testPath ?? "";
  vi.unstubAllGlobals();
  for (const engine of [...EngineStore.Instances]) engine.dispose();
});
