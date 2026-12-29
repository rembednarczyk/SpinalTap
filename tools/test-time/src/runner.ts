import { TestRunner } from "vitest";

/** What the runner needs of Vitest's module cache (`EvaluatedModules` of Vite's module runner). */
interface Modules<M> {
  getModulesByFile(file: string): Set<M> | undefined;
  invalidateModule(module: M): void;
}

/** Vitest puts the worker's module runner on every test runner (`resolveTestRunner`); its types keep it private. */
const modulesOf = (runner: object): Modules<{ evaluated?: boolean }> | undefined =>
  (runner as { moduleRunner?: { evaluatedModules: Modules<{ evaluated?: boolean }> } }).moduleRunner?.evaluatedModules;

/**
 * Runs the setup files again before every test file of a worker without isolation, also under
 * `vitest related` (G-2267). Vitest 5.0.5 drops a setup file from the worker's cache by its short
 * address (`/packages/…`), but `related` has loaded the graph under full paths, so it finds nothing
 * and the setup ran for the worker's first file only. That is how a pull request runs its tests: a
 * file's stubbed `fetch` and its engines stayed for all later files. Here the module goes by its file.
 */
export default class SetupEachFile extends TestRunner {
  override importFile(filepath: string, source: "collect" | "setup"): unknown {
    const modules = source === "setup" ? modulesOf(this) : undefined;
    for (const module of modules?.getModulesByFile(filepath) ?? []) if (module.evaluated) modules?.invalidateModule(module);
    return super.importFile(filepath, source);
  }
}
