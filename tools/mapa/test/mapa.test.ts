import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { checkMap, clustersOf } from "../src/cytaty";

/*
 * The System maps of `docs/mapa` (ADR-0121 (d)): every citation `path symbol` of a card names a file
 * that holds the symbol, and each cluster's `_index.md` is what `tools/mapa/index.py` writes
 * (`pnpm mapa:index`). A citation carries no line number (G-1460): lines move with every edit of the
 * file and broke CI twice in a day, a symbol moves only when the code it names changes. A change that
 * drops a cited symbol fails here with the card and the citation to fix; its author fixes the card in
 * the same pull request (a `docs:` commit). The sample cards in `fixture/` hold the guards.
 */
const ROOT = fileURLToPath(new URL("../../..", import.meta.url));
const MAPS = "docs/mapa";
const FIXTURE = "tools/mapa/test/fixture/mapa";

/** What the generator writes for a cluster (`--stdout`, the file untouched). */
const generated = (cluster: string): string =>
  execFileSync("python3", ["-I", join(ROOT, "tools/mapa/index.py"), "--stdout", cluster], { cwd: ROOT, encoding: "utf8" });

describe("System map (docs/mapa, ADR-0121 (d))", () => {
  it("every citation of a card names a file holding its symbol", () => {
    expect(clustersOf(ROOT, MAPS).length).toBeGreaterThan(0);
    // Each problem names the card's line, the citation and what to fix.
    expect(checkMap(ROOT, MAPS)).toEqual([]);
  });

  it("each cluster's _index.md is the generator's (pnpm mapa:index, never by hand)", () => {
    for (const cluster of clustersOf(ROOT, MAPS)) {
      const index = readFileSync(join(ROOT, cluster, "_index.md"), "utf8");
      expect(index, `${cluster}/_index.md differs from the generator's: run pnpm mapa:index`).toBe(generated(cluster));
    }
  });

  it("on the sample cards: a line number, a citation with no symbol, file or symbol in the file and a verified card with no citation fail", () => {
    const at = "tools/mapa/test/fixture/mapa/wzor";
    const line = "cytat z numerem linii; zapisz `ścieżka symbol` (numery linii przesuwa każda zmiana pliku)";
    expect(checkMap(ROOT, FIXTURE)).toEqual([
      `${at}/forma.md:7: \`tools/mapa/test/fixture/src/zrodlo.ts:2\`: ${line}`,
      `${at}/forma.md:7: \`tools/mapa/test/fixture/src/brak.ts alfa\`: nie ma pliku tools/mapa/test/fixture/src/brak.ts (ścieżka od korzenia repozytorium)`,
      `${at}/pusta.md: status verified bez żadnego cytatu \`ścieżka symbol\``,
      `${at}/zla.md:10: \`tools/mapa/test/fixture/src/zrodlo.ts:2 alfa\`: ${line}`,
      `${at}/zla.md:10: \`tools/mapa/test/fixture/src/zrodlo.ts gamma\`: w pliku nie ma \`gamma\`; popraw kartę`,
    ]);
  });

  it("on the sample cards: lines added to a cited file break no citation (G-1460)", () => {
    const root = mkdtempSync(join(tmpdir(), "mapa-"));
    try {
      cpSync(join(ROOT, "tools/mapa/test/fixture"), join(root, "tools/mapa/test/fixture"), { recursive: true });
      const source = join(root, "tools/mapa/test/fixture/src/zrodlo.ts");
      writeFileSync(source, `// one\n// two\n// three\n${readFileSync(source, "utf8")}`);
      expect(checkMap(root, FIXTURE)).toEqual(checkMap(ROOT, FIXTURE));
      expect(checkMap(root, FIXTURE).some((p) => p.startsWith(`${FIXTURE}/wzor/dobra.md`))).toBe(false);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("on the sample cards: the index lists the cards by kind and the files they cite", () => {
    const index = generated(`${FIXTURE}/wzor`);
    expect(index).toBe(readFileSync(join(ROOT, FIXTURE, "wzor/_index.md"), "utf8"));
    expect(index).toContain("- `tools/mapa/test/fixture/src/zrodlo.ts`: [Dobra karta](dobra.md), [Karta z numerem linii](zla.md)");
    expect(index).toMatch(/## Procesy\n\n- \[Karta z numerem linii\]\(zla\.md\)/);
  });
});
