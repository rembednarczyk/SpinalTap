import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ENTRY_LIMIT, entryOverLimit } from "../src/entry";

/**
 * `CLAUDE.md` is the entry file and holds at most 4096 bytes (ADR-0121 (c)). A section that does
 * not fit moves to its own file and leaves one pointer line behind.
 */

const ROOT = join(__dirname, "..", "..", "..");

describe("CLAUDE.md entry file (ADR-0121 (c))", () => {
  it("keeps the limit at 4 KB", () => {
    expect(ENTRY_LIMIT).toBe(4096);
  });

  it("accepts 4096 bytes and rejects 4097, counting UTF-8 bytes, not characters", () => {
    expect(entryOverLimit("a".repeat(4096))).toBeUndefined();
    expect(entryOverLimit("ą".repeat(2048))).toBeUndefined();
    expect(entryOverLimit("a".repeat(4097))).toContain("4097 B, limit 4096 B");
    expect(entryOverLimit(`${"ą".repeat(2048)}a`)).toContain("4097 B");
    expect(entryOverLimit("ą".repeat(2049))).toContain("4098 B");
  });

  it("tells what to do instead of raising the limit", () => {
    expect(entryOverLimit("a".repeat(5000))).toMatch(/Move a section .* leave one pointer line in CLAUDE\.md/);
  });

  it("holds the real CLAUDE.md to the limit", () => {
    const problem = entryOverLimit(readFileSync(join(ROOT, "CLAUDE.md"), "utf8"));
    expect(problem, problem).toBeUndefined();
  });
});
