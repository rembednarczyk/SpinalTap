import { existsSync, mkdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

/**
 * Files that change together or not at all (G-1907): each is written into `dir` first and only `commit` moves them to
 * their places under `root`, so a download cut short leaves the old set whole. `dir` is on the same disk as `root` (a
 * move is a rename) and is emptied at the start: what an interrupted run left there is no part of this one.
 */
export class StagedFiles {
  private readonly paths = new Set<string>();
  private readonly root: string;
  private readonly dir: string;

  constructor(root: string, dir: string) {
    this.root = root;
    this.dir = dir;
    this.discard();
  }

  /** The file at `path` (from `root`) as it is after `commit`. */
  write(path: string, data: string | Uint8Array): void {
    const file = join(this.dir, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, data);
    this.paths.add(path);
  }

  commit(): void {
    for (const p of this.paths) {
      mkdirSync(dirname(join(this.root, p)), { recursive: true });
      renameSync(join(this.dir, p), join(this.root, p));
    }
    this.discard();
  }

  discard(): void {
    this.paths.clear();
    if (existsSync(this.dir)) rmSync(this.dir, { recursive: true });
  }
}
