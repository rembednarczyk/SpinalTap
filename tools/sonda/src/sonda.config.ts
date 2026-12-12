/**
 * Vitest's config of `pnpm sonda` (ADR-0122 P14), so no probe writes its own: the repository as the root,
 * the setup and global setup of the sim tests' project ("shared" in `vitest.config.ts`, read from there
 * so the two never drift), one test file (`runner.sonda.ts`) and the aliases a probe outside the
 * repository needs, since Node finds no `@seki/*` from the scratchpad:
 * - `@seki/<pakiet>` and its subpaths (`@seki/sim/lublin`) as the package's `exports` say;
 * - `@seki/<pakiet>/src/...` and `@seki/<pakiet>/test/...`: a package's module by its path;
 * - `@seki/sonda`: the probes' library (`tools/sonda/lib.ts`).
 * The probe's time limit is the caller's (`SONDA_TIMEOUT_MS`); `pnpm sonda` kills the run a little earlier.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import repo from "../../../vitest.config.ts";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));

interface ProjectTest {
  readonly name?: string;
  readonly setupFiles?: string | string[];
  readonly globalSetup?: string | string[];
}

/** The sim tests' project of the repository's config. */
const simProject = (): ProjectTest => {
  for (const p of repo.test?.projects ?? []) {
    const test = typeof p === "object" && p !== null && "test" in p ? (p.test as ProjectTest | undefined) : undefined;
    if (test?.name === "shared") return test;
  }
  throw new Error("vitest.config.ts: brak projektu shared (setup testów sim)");
};

const escape = (s: string): string => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");

/** `@seki/<pakiet>[/subpath]` of every package's `exports`, exact. */
const exportAliases = (): { find: RegExp; replacement: string }[] =>
  readdirSync(join(ROOT, "packages"), { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .flatMap((d) => {
      let pkg: { name?: string; exports?: Record<string, string> | string };
      try {
        pkg = JSON.parse(readFileSync(join(ROOT, "packages", d.name, "package.json"), "utf8")) as typeof pkg;
      } catch {
        return [];
      }
      const exp = typeof pkg.exports === "string" ? { ".": pkg.exports } : (pkg.exports ?? {});
      if (!pkg.name) return [];
      return Object.entries(exp).map(([sub, target]) => ({
        find: new RegExp(`^${escape(pkg.name + sub.slice(1))}$`),
        replacement: join(ROOT, "packages", d.name, target),
      }));
    });

const timeoutMs = Number(process.env.SONDA_TIMEOUT_MS ?? 600_000);
const sim = simProject();

export default defineConfig({
  root: ROOT,
  resolve: {
    alias: [
      { find: /^@seki\/sonda$/, replacement: join(ROOT, "tools/sonda/lib.ts") },
      ...exportAliases(),
      { find: /^@seki\/([\w-]+)\/(src|test)\/(.*)$/, replacement: `${join(ROOT, "packages")}/$1/$2/$3` },
    ],
  },
  server: { fs: { allow: ["/"] } },
  test: {
    include: ["tools/sonda/src/runner.sonda.ts"],
    environment: "node",
    isolate: false,
    pool: "forks",
    setupFiles: sim.setupFiles ?? [],
    globalSetup: sim.globalSetup ?? [],
    testTimeout: timeoutMs,
    hookTimeout: timeoutMs,
  },
});
