/**
 * What `mutate.ts` and `dowod.ts` share: the output and work directories, the checks of a commit's
 * paths before any copy is made, and the copies removed at the end, on an error and on Ctrl-C.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { withCleanup } from "../../shots/src/checkout.ts";
import { worktreePorts, type CopyOptions } from "./copies.ts";
import type { Ports } from "./runs.ts";
import { occurrences, type Spec } from "./spec.ts";

/** The file at a commit, or null when it has none. */
export const showAt = (root: string, sha: string, path: string): string | null => {
  const r = spawnSync("git", ["show", `${sha}:${path}`], { cwd: root, encoding: "utf8", maxBuffer: 64 << 20 });
  return r.status === 0 ? r.stdout : null;
};

/** Paths (files or directories) the commit has not. */
export const missingAt = (root: string, sha: string, paths: readonly string[]): string[] =>
  paths.filter((p) => spawnSync("git", ["cat-file", "-e", `${sha}:${p.replace(/\/$/, "")}`], { cwd: root }).status !== 0);

/** What makes the spec unrunnable on the commit, before any copy: a missing file or test, a text not once. */
export const specProblems = (root: string, sha: string, spec: Spec): string[] => {
  const out: string[] = [];
  for (const m of spec.mutations) {
    const source = showAt(root, sha, m.file);
    if (source === null) out.push(`${m.name}: brak pliku ${m.file} w ${sha.slice(0, 8)}`);
    else {
      const n = occurrences(source, m.text);
      if (n !== 1) out.push(`${m.name}: tekst występuje w ${m.file} ${n} razy (ma raz)`);
    }
  }
  for (const t of missingAt(root, sha, [...new Set(spec.mutations.flatMap((m) => m.tests))])) out.push(`brak testu ${t} w ${sha.slice(0, 8)}`);
  return out;
};

/** The output directory (made) and a new work directory for the copies, outside the checkout. */
export const directories = (root: string, out: string | null, name: string): { out: string; work: string } => {
  const dir = resolve(root, out ?? join("reports", name));
  mkdirSync(dir, { recursive: true });
  return { out: dir, work: mkdtempSync(join(tmpdir(), "seki-dowod-")) };
};

/** Runs `body` with the real port; every copy and the work directory removed after it, whatever happens. */
export const withCopies = <T>(o: CopyOptions, body: (ports: Ports) => Promise<T>): Promise<T> => {
  const ports = worktreePorts(o);
  return withCleanup(() => {
    ports.closeAll();
    rmSync(o.work, { recursive: true, force: true });
  }, () => body(ports));
};

/** Writes the result's JSON and text into the output directory. */
export const writeResult = (out: string, name: string, json: unknown, lines: readonly string[]): void => {
  writeFileSync(join(out, `${name}.json`), `${JSON.stringify(json, null, 1)}\n`);
  writeFileSync(join(out, `${name}.txt`), `${lines.join("\n")}\n`);
};
