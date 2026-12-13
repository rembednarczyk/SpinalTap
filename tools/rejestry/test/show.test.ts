import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, describe, expect, it } from "vitest";

// ADR-0122 P12: `rej.py show ID [--pola …]` prints one entry with its source line numbers, from the
// register or the archive, and exits 1 for an unknown ID. Small sample registers in a temp directory.
const REJ = join(resolve(import.meta.dirname, "../../.."), "tools/rejestry/rej.py");

const FILES: Record<string, string> = {
  "glitches.md": `# Rejestr glitchy

### G-010 Auto przelatuje przez most
- Ważność: S3 · Zasięg: jeden most
- Opis: auto spada.
- Status: w PR #77; wcześniej: zgłoszone
- Klucze skanu: car-fall nabrzeze-0-1 10,20
- Pakiet właściciela: packages/sim

### G-011 Gracz wpada pod podłogę
- Status: zgłoszone
`,
  "glitches-archiwum.md": "# Archiwum\n\n### G-001 Stary\n- Status: naprawione (1.12, #5 scalony)\n\n## Inne\n",
  "topografia.md": `# Topografia

| ID | Miejsce | W grze | W rzeczywistości | Rodzaj | Status |
|---|---|---|---|---|---|
| T-001 | Podzamcze, targ | budynki wycięte | zabudowa | teren | celowe (scena targu) |
| T-0012 | Plac | brak | jest | teren | do poprawy |
`,
  "backlog.md": "# Backlog\n\n## Następne\n\n1. **Pierwsza.** Opis.\n2. **Druga.** Opis\n   ciąg dalszy.\n\n## Później\n\n3. **Stara.**\n",
};

const dir = mkdtempSync(join(tmpdir(), "rej-show-"));
mkdirSync(join(dir, "docs"));
for (const [name, text] of Object.entries(FILES)) writeFileSync(join(dir, "docs", name), text);
afterAll(() => rmSync(dir, { recursive: true, force: true }));

const show = (...args: string[]) => {
  const r = spawnSync("python3", ["-I", REJ, "show", ...args], { cwd: dir, encoding: "utf8" });
  return { code: r.status, out: r.stdout };
};

describe("rej.py show (ADR-0122 P12)", () => {
  it("prints a glitch block alone, with its lines, and stops before the next heading", () => {
    const r = show("G-010");
    expect(r.code).toBe(0);
    expect(r.out).toBe(
      "G-010 docs/glitches.md:3-8\n3: ### G-010 Auto przelatuje przez most\n4: - Ważność: S3 · Zasięg: jeden most\n5: - Opis: auto spada.\n" +
        "6: - Status: w PR #77; wcześniej: zgłoszone\n7: - Klucze skanu: car-fall nabrzeze-0-1 10,20\n8: - Pakiet właściciela: packages/sim\n",
    );
  });

  it("keeps only the fields asked for, without case or Polish letters", () => {
    expect(show("g-010", "--pola", "status,klucze,WAZNOSC").out).toBe(
      "G-010 docs/glitches.md:3-8\n3: ### G-010 Auto przelatuje przez most\n4: - Ważność: S3 · Zasięg: jeden most\n" +
        "6: - Status: w PR #77; wcześniej: zgłoszone\n7: - Klucze skanu: car-fall nabrzeze-0-1 10,20\n",
    );
  });

  it("finds an archived glitch, a topography row by its columns and a backlog item with its continuation", () => {
    expect(show("G-001").out).toBe("G-001 docs/glitches-archiwum.md:3-4\n3: ### G-001 Stary\n4: - Status: naprawione (1.12, #5 scalony)\n");
    expect(show("T-001", "--pola", "status,miejsce").out).toBe("T-001 docs/topografia.md:5\n5: T-001 · Miejsce: Podzamcze, targ · Status: celowe (scena targu)\n");
    expect(show("T-001").out).toContain("5: | T-001 | Podzamcze, targ |");
    expect(show("B-2").out).toBe("B-2 docs/backlog.md:6-7\n6: 2. **Druga.** Opis\n7:    ciąg dalszy.\n");
  });

  it("exits 1 for an unknown ID, a prefix of a longer one, an item outside „Następne” and a wrong form", () => {
    for (const id of ["G-999", "G-01", "T-01", "B-3", "X-1"]) {
      const r = show(id);
      expect(r.code, id).toBe(1);
      expect(r.out, id).toMatch(/^show: /);
    }
  });
});
