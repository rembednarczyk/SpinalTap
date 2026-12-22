import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, describe, expect, it } from "vitest";

// The user's rule of 22.12: one order repairs a whole package of glitches that depend on each other.
// `rej.py paczka` lists the open entries whose text shows such a link, with the reason.
const REJ = join(resolve(import.meta.dirname, "../../.."), "tools/rejestry/rej.py");

const entry = (id: string, title: string, body: string, status = "zgłoszone") => `### ${id} ${title}\n- Opis: ${body}\n- Status: ${status}\n\n`;
const common = Array.from({ length: 13 }, (_, i) => entry(`G-${100 + i}`, "Skan", "liczy glitch-scan.ts.")).join("");

const REGISTER = `# Rejestr

${entry("G-010", "Auto zabija cudzym kontem", "strike.ts i glitch-scan.ts, patrz G-011.")}${entry("G-011", "Wybuch bez sprawcy", "sabotage-loud.ts.")}${entry("G-012", "Zderzak", "`strike.ts:181` ustawia sprawcę.")}${entry("G-013", "Odsyła do pierwszego", "to samo co G-010.")}${entry("G-014", "Odłożony", "strike.ts, G-010.", "odłożone (13.12)")}${entry("G-015", "Obcy", "strike.tsx, G-0101, big-strike.ts.")}${common}`;

const dir = mkdtempSync(join(tmpdir(), "rej-paczka-"));
mkdirSync(join(dir, "docs"));
writeFileSync(join(dir, "docs", "glitches.md"), REGISTER + "### G-020 Skan A\n- Status: zgłoszone\n- Klucze skanu: car-fall nabrzeze-0-1 10,20\n\n### G-021 Skan B\n- Status: potwierdzone\n- Klucze skanu: tree-road plac-0-0 1,1; car-fall nabrzeze-0-1 30,40\n\n### G-022 Skan C\n- Status: zgłoszone\n- Klucze skanu: car-fall nabrzeze-0-2 10,20\n");
afterAll(() => rmSync(dir, { recursive: true, force: true }));

const paczka = (id: string) => {
  const r = spawnSync("python3", ["-I", REJ, "paczka", id], { cwd: dir, encoding: "utf8" });
  return { code: r.status, out: r.stdout };
};

describe("rej.py paczka (decision of 22.12)", () => {
  it("lists entries linked by number in either direction, then by a shared code file; not the shelved or similar names", () => {
    expect(paczka("g-010")).toEqual({
      code: 0,
      out: "G-010: 3 kandydatów\n- G-011 · Wybuch bez sprawcy · numer\n- G-013 · Odsyła do pierwszego · numer\n- G-012 · Zderzak · strike.ts\n",
    });
  });

  it("joins the same kind of scan in the same cell only", () => {
    expect(paczka("G-020").out).toBe("G-020: 1 kandydatów\n- G-021 · Skan B · skan car-fall nabrzeze-0-1\n");
  });

  it("says when there is no trace, and fails for an entry that is not open", () => {
    expect(paczka("G-015").out).toBe("G-015: bez śladów zależności, sprawdź pliki w kodzie\n");
    expect(paczka("G-014").code).toBe(1);
    expect(paczka("G-999").code).toBe(1);
  });
});
