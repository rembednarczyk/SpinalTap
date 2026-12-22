import { existsSync, readdirSync, statSync } from "node:fs";
import { basename, dirname, join } from "node:path";

/**
 * Where the map's recomputing (`BAKE_STEPS` in `steps.ts`) writes, repo paths: a directory (all of it), a file, or the
 * files of one directory by a `*` in the name. The one list of the baked tables (G-1906): `tools/merge-main.sh` commits
 * them after a merge (through `list-tables.ts`), `pnpm map:refresh` compares them and its workflow commits them. A new
 * table outside it fails `tools/map-przelicz/test/tables.test.ts`.
 */
export const BAKED_TABLES: readonly string[] = [
  "packages/sim/src/content/lublin",
  "packages/app/public/map",
  "packages/app/src/*.generated.ts",
  "packages/engine/src/renderer/mapcity/skyline-landmarks.generated.ts",
  "packages/sim/src/content/scene-blocks.generated.ts",
  "packages/sim/src/content/metro-ground.generated.ts",
  "packages/sim/src/content/crowd-reach.generated.ts",
  "packages/sim/src/content/off-tile-counts.generated.ts",
  "packages/sim/src/content/nav-ground.generated.ts",
  "packages/sim/src/content/actor-reach.generated.ts",
];

/** The files under `root` that the entries (as in `BAKED_TABLES`) name, sorted; an entry with no file gives none. */
export const filesOf = (root: string, entries: readonly string[]): string[] => {
  const files = new Set<string>();
  for (const entry of entries) {
    const at = join(root, entry);
    if (entry.includes("*")) {
      const [dir, [head = "", tail = ""]] = [dirname(entry), basename(entry).split("*")];
      if (!existsSync(join(root, dir))) continue;
      for (const f of readdirSync(join(root, dir))) if (f.startsWith(head) && f.endsWith(tail)) files.add(`${dir}/${f}`);
    } else if (!existsSync(at)) continue;
    else if (statSync(at).isFile()) files.add(entry);
    else for (const f of readdirSync(at, { recursive: true, encoding: "utf8" })) if (statSync(join(at, f)).isFile()) files.add(`${entry}/${f.split("\\").join("/")}`);
  }
  return [...files].sort();
};
