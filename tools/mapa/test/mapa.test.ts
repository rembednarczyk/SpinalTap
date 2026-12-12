import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { checkMap, clustersOf } from "../src/cytaty";

/*
 * The System maps of `docs/mapa` (ADR-0121 (d)): every citation `path:line symbol` of a card stands on
 * its symbol, and each cluster's `_index.md` is what `tools/mapa/index.py` writes (`pnpm mapa:index`).
 * A change that moves a cited line fails here with the card and the citation to fix; its author fixes
 * the card in the same pull request (a `docs:` commit). The sample cards in `fixture/` hold the guards.
 */
const ROOT = fileURLToPath(new URL("../../..", import.meta.url));
const MAPS = "docs/mapa";
const FIXTURE = "tools/mapa/test/fixture/mapa";

/** What the generator writes for a cluster (`--stdout`, the file untouched). */
const generated = (cluster: string): string =>
  execFileSync("python3", ["-I", join(ROOT, "tools/mapa/index.py"), "--stdout", cluster], { cwd: ROOT, encoding: "utf8" });

describe("System map (docs/mapa, ADR-0121 (d))", () => {
  it("every citation of a card stands on its symbol", () => {
    expect(clustersOf(ROOT, MAPS).length).toBeGreaterThan(0);
    // Each problem names the card's line, the citation and where the symbol is now.
    expect(checkMap(ROOT, MAPS)).toEqual([]);
  });

  it("each cluster's _index.md is the generator's (pnpm mapa:index, never by hand)", () => {
    for (const cluster of clustersOf(ROOT, MAPS)) {
      const index = readFileSync(join(ROOT, cluster, "_index.md"), "utf8");
      expect(index, `${cluster}/_index.md differs from the generator's: run pnpm mapa:index`).toBe(generated(cluster));
    }
  });

  it("on the sample cards: a moved line, a citation with no symbol or file and a verified card with no citation fail", () => {
    const at = "tools/mapa/test/fixture/mapa/wzor";
    expect(checkMap(ROOT, FIXTURE)).toEqual([
      `${at}/forma.md:7: \`tools/mapa/test/fixture/src/zrodlo.ts:2\`: cytat bez symbolu albo w złej formie; zapisz \`ścieżka:linia symbol\``,
      `${at}/forma.md:7: \`tools/mapa/test/fixture/src/brak.ts:1 alfa\`: nie ma pliku tools/mapa/test/fixture/src/brak.ts (ścieżka od korzenia repozytorium)`,
      `${at}/pusta.md: status verified bez żadnego cytatu \`ścieżka:linia symbol\``,
      `${at}/zla.md:10: \`tools/mapa/test/fixture/src/zrodlo.ts:3 alfa\`: w linii 3 nie ma \`alfa\` (jest w linii 2; popraw numer w karcie)`,
    ]);
  });

  it("on the sample cards: the index lists the cards by kind and the files they cite", () => {
    const index = generated(`${FIXTURE}/wzor`);
    expect(index).toBe(readFileSync(join(ROOT, FIXTURE, "wzor/_index.md"), "utf8"));
    expect(index).toContain("- `tools/mapa/test/fixture/src/zrodlo.ts`: [Dobra karta](dobra.md), [Karta z przesuniętą linią](zla.md)");
    expect(index).toMatch(/## Procesy\n\n- \[Karta z przesuniętą linią\]\(zla\.md\)/);
  });
});
