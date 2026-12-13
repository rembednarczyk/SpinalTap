import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
// @ts-expect-error plain ESM script without types
import { fold, heading } from "../changelog.mjs";

const BASE = "# Dziennik zmian\n\n## Nieopublikowane (0.1.0)\n\n### 1 listopada 2026\n- Stara linia.\n";

describe("changelog fragments (changelog.d)", () => {
  it("names the date in Polish", () => {
    expect(heading("2026-11-01")).toBe("### 1 listopada 2026");
  });

  it("adds a fragment on top of an existing date", () => {
    const out = fold(BASE, "### 1 listopada 2026", ["Nowa linia."]);
    expect(out).toContain("### 1 listopada 2026\n- Nowa linia.\n- Stara linia.\n");
  });

  it("opens a new date right under the unreleased heading", () => {
    const out = fold(BASE, "### 2 listopada 2026", ["- Jutro."]);
    expect(out.indexOf("### 2 listopada 2026\n- Jutro.")).toBeLessThan(out.indexOf("### 1 listopada 2026"));
  });

  it("folds only with --zwin: without it it exits 2, with --help it prints the help (exit 0, ADR-0122 P11); both keep the files", () => {
    const script = resolve(__dirname, "../changelog.mjs");
    const dir = mkdtempSync(join(tmpdir(), "changelog-"));
    try {
      mkdirSync(join(dir, "changelog.d"));
      const entry = join(dir, "changelog.d", "2026-11-02-a.md");
      writeFileSync(entry, "Linia (G-1).\n");
      writeFileSync(join(dir, "CHANGELOG.md"), BASE);
      for (const [args, code] of [[[], 2], [["--help"], 0]] as const) {
        const run = spawnSync(process.execPath, [script, ...args], { cwd: dir, encoding: "utf8" });
        expect(run.status).toBe(code);
        expect(existsSync(entry)).toBe(true);
      }
      expect(spawnSync(process.execPath, [script, "--help"], { cwd: dir, encoding: "utf8" }).stdout).toMatch(/^Zwija wpisy changelog\.d.*\nUżycie: pnpm changelog --zwin/);
      expect(spawnSync(process.execPath, [script, "--zwin"], { cwd: dir }).status).toBe(0);
      expect(existsSync(entry)).toBe(false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
