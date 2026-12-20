import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { distState, staleReason } from "../src/dist.ts";

/**
 * G-1749: a local e2e run took a preview of a dist hours older than the code and its snapshot was
 * 23% off CI's. Fake checkouts with set mtimes; `tools/e2e.sh` itself runs on one to show it refuses
 * before any port, lock or Playwright.
 */

const REPO = join(import.meta.dirname, "../../..");
const base = mkdtempSync(join(tmpdir(), "czekaj-dist-"));
afterAll(() => rmSync(base, { recursive: true, force: true }));

const T0 = new Date("2026-12-20T10:00:00Z");
const at = (min: number): Date => new Date(T0.getTime() + min * 60_000);

let n = 0;
/** A checkout with `files` (path relative to the root → mtime in minutes after T0). */
const checkout = (files: Record<string, number>): string => {
  const root = join(base, `c${n++}`);
  for (const [rel, min] of Object.entries(files)) {
    const path = join(root, rel);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, "x");
    utimesSync(path, at(min), at(min));
  }
  return root;
};

const SOURCES = { "packages/core/src/a.ts": 0, "packages/sim/src/world/b.ts": 5, "packages/app/index.html": 1, "packages/app/vite.config.ts": 1 };

describe("dist against the code (G-1749)", () => {
  it("is fresh when dist/index.html is newer than every input of the build", () => {
    const s = distState(checkout({ ...SOURCES, "packages/app/dist/index.html": 10 }));
    expect(s.fresh).toBe(true);
    expect(s.newest?.path).toBe("packages/sim/src/world/b.ts");
    expect(staleReason(s)).toBeNull();
  });

  it("is stale after an edit in any package's src, a static file or the page, and names the newest", () => {
    for (const late of ["packages/engine/src/npr/c.ts", "packages/app/public/map/d.bin", "packages/app/index.html"]) {
      const s = distState(checkout({ ...SOURCES, "packages/app/dist/index.html": 10, [late]: 20 }));
      expect(s.fresh, late).toBe(false);
      expect(s.newest?.path).toBe(late);
      expect(staleReason(s)).toMatch(new RegExp(`^e2e: packages/app/dist \\(2026-12-20 10:10:00 UTC\\) jest starszy niż ${late} \\(2026-12-20 10:20:00 UTC\\)`));
    }
  });

  it("ignores files outside the build's inputs and calls a missing dist stale", () => {
    expect(distState(checkout({ ...SOURCES, "packages/app/dist/index.html": 10, "packages/sim/test/e.test.ts": 30, "docs/f.md": 30 })).fresh).toBe(true);
    const none = distState(checkout(SOURCES));
    expect(none).toMatchObject({ built: null, fresh: false });
    expect(staleReason(none)).toMatch(/^e2e: brak packages\/app\/dist\/index\.html/);
  });

  it("tools/e2e.sh refuses a stale dist with code 4 before the port and Playwright", () => {
    const root = checkout({ ...SOURCES, "packages/app/dist/index.html": 3 });
    for (const f of ["tools/e2e.sh", "tools/czekaj/src/dist.ts"]) {
      mkdirSync(dirname(join(root, f)), { recursive: true });
      copyFileSync(join(REPO, f), join(root, f));
    }
    // A lock of its own, so a run without the check never waits on another checkout's e2e.
    const r = spawnSync("bash", [join(root, "tools/e2e.sh"), "e2e/x.spec.ts"], { encoding: "utf8", env: { ...process.env, TMPDIR: root, E2E_PORT: "1" } });
    expect(r.stderr).toMatch(/jest starszy niż packages\/sim\/src\/world\/b\.ts/);
    expect(r.stderr).not.toMatch(/e2e: port /);
    expect(r.status).toBe(4);
  });
});
