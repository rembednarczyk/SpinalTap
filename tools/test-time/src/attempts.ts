import { existsSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

/**
 * G-1261: a job re-run in CI uploads its artifacts again, beside those of the attempts before it
 * (run 48955701828: `blob-4` of attempt 1 and of attempt 2 in one run). `download-artifact` keeps
 * one artifact of a name, the one of the highest ID, and the IDs do not follow the time: attempt
 * 2's `blob-4` had 16609443439, attempt 1's 16609586980, so the merge took the failed shard's
 * report and the run stayed red after the shard passed. `ci.yml` puts the attempt in the name
 * (`blob-4-attempt-2`), downloads every attempt, each into its own directory, and keeps only the
 * newest attempt of each part: a shard not re-run keeps its first attempt.
 */

const ATTEMPT = /^(.+)-attempt-(\d+)$/;

/** The part and attempt of an artifact; a name without the attempt (runs before G-1261) is attempt 0. */
const parse = (name: string): { part: string; attempt: number } => {
  const m = ATTEMPT.exec(name);
  return m ? { part: m[1]!, attempt: Number(m[2]) } : { part: name, attempt: 0 };
};

/** Of artifacts' names, the newest attempt of each part, in the order given. */
export const latestAttempts = (names: readonly string[]): string[] => {
  const newest = new Map<string, number>();
  for (const name of names) {
    const { part, attempt } = parse(name);
    newest.set(part, Math.max(attempt, newest.get(part) ?? -1));
  }
  return names.filter((name) => {
    const { part, attempt } = parse(name);
    return newest.get(part) === attempt;
  });
};

/** Removes from `dir` the artifacts' directories of the older attempts; the names kept and removed. */
export const keepLatestAttempts = (dir: string): { kept: string[]; removed: string[] } => {
  const names = existsSync(dir) ? readdirSync(dir).sort() : [];
  const kept = latestAttempts(names);
  const removed = names.filter((n) => !kept.includes(n));
  for (const n of removed) rmSync(join(dir, n), { recursive: true, force: true });
  return { kept, removed };
};

const main = (): void => {
  const dir = process.argv[2];
  if (!dir) {
    console.error("usage: node tools/test-time/src/attempts.ts <dir of downloaded artifacts>");
    process.exitCode = 2;
    return;
  }
  const { kept, removed } = keepLatestAttempts(dir);
  console.log(`kept: ${kept.join(", ") || "none"}`);
  console.log(`older attempts removed: ${removed.join(", ") || "none"}`);
};

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) main();
