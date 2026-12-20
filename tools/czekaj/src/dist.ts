/**
 * Is `packages/app/dist` as new as the code (G-1749)? `tools/e2e.sh` asks before Playwright starts:
 * the preview (`reuseExistingServer` or a fresh one) serves whatever dist holds, so a dist built
 * before the last edit, merge or checkout measures old code. A run on it once gave a local snapshot
 * 23% off CI's and cost a whole round of fixes. CI builds dist right before `pnpm test:e2e` and
 * never calls this.
 *
 * Inputs of `vite build`: the sources of every package, the app's static files, its page and config.
 * Their newest mtime against the mtime of `dist/index.html`; git sets the mtime of every file it
 * writes, so a pull, merge or checkout after the build makes dist stale too.
 */
import { readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

export interface DistState {
  /** `dist/index.html` time in ms, null without a build. */
  readonly built: number | null;
  /** The newest input of the build, relative to the root. */
  readonly newest: { readonly path: string; readonly mtime: number } | null;
  readonly fresh: boolean;
}

const mtimeOf = (path: string): number | null => {
  try {
    return statSync(path).mtimeMs;
  } catch {
    return null;
  }
};

/** Every file under `dir` (missing `dir`: none). */
const filesUnder = (dir: string): string[] => {
  try {
    return readdirSync(dir, { recursive: true, withFileTypes: true })
      .filter((e) => e.isFile())
      .map((e) => join(e.parentPath, e.name));
  } catch {
    return [];
  }
};

const buildInputs = (root: string): string[] => {
  const app = join(root, "packages/app");
  const packages = readdirSync(join(root, "packages"), { withFileTypes: true }).filter((e) => e.isDirectory());
  return [
    ...packages.flatMap((p) => filesUnder(join(root, "packages", p.name, "src"))),
    ...filesUnder(join(app, "public")),
    join(app, "index.html"),
    join(app, "vite.config.ts"),
  ];
};

export const distState = (root: string): DistState => {
  const built = mtimeOf(join(root, "packages/app/dist/index.html"));
  let newest: DistState["newest"] = null;
  for (const path of buildInputs(root)) {
    const mtime = mtimeOf(path);
    if (mtime !== null && (newest === null || mtime > newest.mtime)) newest = { path: relative(root, path), mtime };
  }
  return { built, newest, fresh: built !== null && (newest === null || newest.mtime <= built) };
};

const clock = (ms: number): string => new Date(ms).toISOString().replace("T", " ").slice(0, 19);

/** One line for `tools/e2e.sh` when dist is stale; null when fresh. */
export const staleReason = (s: DistState): string | null => {
  if (s.fresh) return null;
  const fix = "zbuduj go (`pnpm build`, agent przez seki-heavy); podgląd już działający na porcie poda wtedy nowy dist";
  if (s.built === null || s.newest === null) return `e2e: brak packages/app/dist/index.html; ${fix}`;
  return `e2e: packages/app/dist (${clock(s.built)} UTC) jest starszy niż ${s.newest.path} (${clock(s.newest.mtime)} UTC), Playwright zmierzyłby stary kod; ${fix}`;
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const reason = staleReason(distState(process.argv[2] ?? process.cwd()));
  if (reason !== null) console.error(reason);
  process.exitCode = reason === null ? 0 : 4;
}
