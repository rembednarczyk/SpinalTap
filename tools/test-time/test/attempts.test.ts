import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { shards } from "../src/artifacts.ts";
import { keepLatestAttempts, latestAttempts } from "../src/attempts.ts";

/**
 * G-1261: run 48955701828 (#1646) re-ran its failed unit shard 4, which passed, and the job that
 * merges the shards read attempt 1's `blob-4` again (download-artifact keeps one artifact of a
 * name, by the highest ID, and attempt 2's had the lower). The merge of every shard must take the
 * newest attempt of each.
 */

const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

const tmp = (): string => {
  const d = mkdtempSync(join(tmpdir(), "test-time-attempts-"));
  dirs.push(d);
  return d;
};

const write = (path: string, body: string): void => {
  mkdirSync(join(path, ".."), { recursive: true });
  writeFileSync(path, body);
};

/** The steps of each job of a workflow: job id, the step's text. */
const steps = (yml: string): { job: string; text: string }[] => {
  const out: { job: string; text: string }[] = [];
  let job = "";
  let inJobs = false;
  for (const line of yml.split("\n")) {
    if (/^\S/.test(line)) inJobs = line.startsWith("jobs:");
    const j = inJobs ? /^ {2}([\w-]+):\s*$/.exec(line) : null;
    if (j) job = j[1]!;
    else if (job && /^ {6}- /.test(line)) out.push({ job, text: line });
    else if (job && out.length > 0 && out.at(-1)!.job === job && /^ {8}/.test(line)) out.at(-1)!.text += `\n${line}`;
  }
  return out;
};

const field = (text: string, key: string): string | undefined => new RegExp(`^\\s+${key}:\\s*(.*)$`, "m").exec(text)?.[1]?.trim();

describe("the newest attempt of each part of a CI run (G-1261)", () => {
  it("takes the re-run shard's attempt and the first attempt of the shards not re-run", () => {
    // Run 48955701828 as its attempt 2 sees it, with the attempt in the names.
    const names = ["blob-3-attempt-1", "blob-4-attempt-2", "blob-2-attempt-1", "blob-4-attempt-1", "blob-1-attempt-1"];
    expect(latestAttempts(names)).toEqual(["blob-3-attempt-1", "blob-4-attempt-2", "blob-2-attempt-1", "blob-1-attempt-1"]);
    // Attempts by number, not by text; a third attempt of one shard after a second of another.
    expect(latestAttempts(["blob-1-attempt-9", "blob-1-attempt-10", "blob-2-attempt-2", "blob-2-attempt-3"])).toEqual(["blob-1-attempt-10", "blob-2-attempt-3"]);
    // Runs before G-1261 (no attempt in the name, as the reference runs of main) keep every part.
    expect(latestAttempts(["unit-times-1", "unit-times-2"])).toEqual(["unit-times-1", "unit-times-2"]);
    expect(latestAttempts(["blob-4", "blob-4-attempt-2"])).toEqual(["blob-4-attempt-2"]);
    expect(latestAttempts([])).toEqual([]);
  });

  it("leaves only the newest attempt's directories of the downloaded blob reports", () => {
    const dir = tmp();
    write(join(dir, "blob-4-attempt-1", "blob-4-5.json"), "attempt 1");
    write(join(dir, "blob-4-attempt-2", "blob-4-5.json"), "attempt 2");
    write(join(dir, "blob-1-attempt-1", "blob-1-5.json"), "shard 1");
    expect(keepLatestAttempts(dir)).toEqual({ kept: ["blob-1-attempt-1", "blob-4-attempt-2"], removed: ["blob-4-attempt-1"] });
    expect(readdirSync(dir).sort()).toEqual(["blob-1-attempt-1", "blob-4-attempt-2"]);
    expect(readFileSync(join(dir, "blob-4-attempt-2", "blob-4-5.json"), "utf8")).toBe("attempt 2");
    expect(keepLatestAttempts(join(dir, "none"))).toEqual({ kept: [], removed: [] });
  });

  it("reads the unit times of a shard's newest attempt only", () => {
    const dir = tmp();
    const times = (ms: number): string => JSON.stringify({ files: { "a.test.ts": { ms, importMs: 0 } }, tests: {} });
    write(join(dir, "unit-times-4-attempt-1", "unit-times-4.json"), times(20_500));
    write(join(dir, "unit-times-4-attempt-2", "unit-times-4.json"), times(10_400));
    write(join(dir, "unit-times-1-attempt-1", "unit-times-1.json"), times(1000));
    expect(shards(dir).map((s) => s.files["a.test.ts"]!.ms)).toEqual([1000, 10_400]);
  });

  it("ci.yml names a part's artifacts by the attempt and reads the newest attempt of each part", () => {
    const yml = readFileSync(new URL("../../../.github/workflows/ci.yml", import.meta.url), "utf8");
    const all = steps(yml);
    const uploads = all.filter((s) => s.text.includes("actions/upload-artifact@"));
    const downloads = all.filter((s) => s.text.includes("actions/download-artifact@"));
    const named = (prefix: string) => uploads.filter((s) => field(s.text, "name")?.startsWith(prefix));
    // Every artifact of a matrix part (unit and e2e shards) and of the merge carries the attempt.
    for (const prefix of ["blob-", "unit-times-", "e2e-reports-", "coverage"]) {
      const u = named(prefix);
      expect(u.length, prefix).toBeGreaterThan(0);
      for (const s of u) expect(field(s.text, "name"), `${s.job}: ${prefix}`).toMatch(/-attempt-\$\{\{ github\.run_attempt \}\}$/);
    }
    // A download by pattern keeps each artifact in its own directory: merge-multiple would put both
    // attempts' files of one name in one place, and either could stay.
    const byPattern = downloads.filter((s) => field(s.text, "pattern"));
    expect(byPattern.map((s) => field(s.text, "pattern")).sort()).toEqual(["blob-*", "unit-times-*"]);
    for (const s of byPattern) expect(field(s.text, "merge-multiple"), `${s.job}: ${field(s.text, "pattern")}`).not.toBe("true");
    // The blob reports: the step after the download keeps the newest attempt of the directory it went to.
    const blob = byPattern.find((s) => field(s.text, "pattern") === "blob-*")!;
    const next = all[all.indexOf(blob) + 1]!;
    expect(next.job).toBe(blob.job);
    expect(field(blob.text, "path")).toBe("${{ runner.temp }}/blob");
    expect(next.text).toMatch(/node tools\/test-time\/src\/attempts\.ts "\$RUNNER_TEMP\/blob"\n[\s\S]*cp "\$RUNNER_TEMP"\/blob\/\*\/\* \.vitest\/blob\//);
    // The unit times: compare.ts reads them through shards(), which keeps the newest attempt.
    const times = byPattern.find((s) => field(s.text, "pattern") === "unit-times-*")!;
    expect(yml).toContain(`node tools/test-time/src/compare.ts "$RUNNER_TEMP/times/head"`);
    expect(field(times.text, "path")).toBe("${{ runner.temp }}/times/head");
  });
});
