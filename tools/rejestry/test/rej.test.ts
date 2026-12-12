import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

// ADR-0121 (a): the registers' index, the closed set of glitch statuses and `normalize`, on small
// sample registers in a temporary directory (the tool works on `docs/` of its current directory).
const ROOT = resolve(import.meta.dirname, "../../..");
const REJ = join(ROOT, "tools/rejestry/rej.py");

const GLITCHES = `# Rejestr glitchy

## Otwarte

### G-010 Auto przelatuje przez most
- Status: w PR #77; wcześniej: zgłoszone
- Ważność: S3 · Zasięg: jeden most
- Pakiet właściciela: packages/sim

### G-011 Gracz wpada pod podłogę metra
- Status: nowy (11.12)
- Ważność: S2 · Zasięg: peron
- Pakiet właściciela: packages/engine

### G-012 Krawężnik ma zygzak
- Status: część 1 scalona (#5); zostaje druga
- Ważność: S4 · Zasięg: 2 miejsca
- Pakiet właściciela: tools/osm-import

### G-013 Lampa w koronie drzewa
- Status: kontrola w main (#9); do zrobienia reguła
- Ważność: S1 · Zasięg: miasto

### G-132 Smoke quicksave
- Status: później
- Ważność: S4 · Zasięg: CI
`;

const BACKLOG = `# Backlog

## Następne

1. **[1.12] Trasa pierwszych dwóch godzin.** Szkic.
2. **[4.12, decyzja] Nowe pojazdy:** opis.

## Później

1. **Stara pozycja.** Nie w indeksie.
`;

const DECISIONS = `# Decyzje

## Sposób pracy

- **Stara decyzja (1.12):** dawno.
- **Świeża decyzja (10.12):** wczoraj.
- **Tryb nieobecności (15.11, 11.12):** dwie daty, liczy się późniejsza.
`;

const TOPO = `# Topografia

| ID | Miejsce | W grze | W rzeczywistości | Rodzaj | Status |
|---|---|---|---|---|---|
| T-001 | Podzamcze, targ | budynki wycięte | zabudowa | teren | celowe (scena targu) |
| T-002 | Plac Zamkowy | brak | jest | teren | do poprawy; G-012 |
`;

let dirs: string[] = [];

function registers(glitches = GLITCHES): string {
  const dir = mkdtempSync(join(tmpdir(), "rej-"));
  dirs.push(dir);
  mkdirSync(join(dir, "docs"));
  const files: Record<string, string> = { "glitches.md": glitches, "glitches-archiwum.md": "# Archiwum\n\n### G-001 Stary\n", "backlog.md": BACKLOG, "decyzje.md": DECISIONS, "topografia.md": TOPO };
  for (const [name, text] of Object.entries(files)) writeFileSync(join(dir, "docs", name), text);
  return dir;
}

function rej(cwd: string, ...args: string[]) {
  const r = spawnSync("python3", ["-I", REJ, ...args], { cwd, encoding: "utf8" });
  return { code: r.status, out: r.stdout, err: r.stderr };
}

const doc = (dir: string, name: string) => readFileSync(join(dir, "docs", name), "utf8");
const section = (index: string, heading: string) => index.split(`## ${heading}`)[1]!.split("\n## ")[0]!;

afterEach(() => {
  for (const d of dirs) rmSync(d, { recursive: true, force: true });
  dirs = [];
});

describe("rej.py index (ADR-0121 (a))", () => {
  it("writes one line per entry and the „Teraz” section", () => {
    const dir = registers();
    expect(rej(dir, "index", "--dzis", "12.12").code).toBe(0);
    const index = doc(dir, "rejestry-indeks.md");
    expect(index).toMatch(/^# Indeks rejestrów\n\nPlik generowany .*nie edytuj/);
    expect(index).toContain("- G-010 · S3 · w PR #77 · packages/sim · Auto przelatuje przez most");
    expect(index).toContain("- G-013 · S1 · ? kontrola w main (#9); d… · ? · Lampa w koronie drzewa");
    expect(index).toContain("- 2. [4.12, decyzja] Nowe pojazdy");
    expect(index).not.toContain("Stara pozycja");
    expect(index).toContain("- 11.12 · Tryb nieobecności (15.11, 11.12)");
    expect(index).toContain("- T-001 · Podzamcze, targ · celowe\n- T-002 · Plac Zamkowy · do poprawy\n");
    const now = section(index, "Teraz");
    expect(now).toContain("- G-010 ·");
    // S1–S2 only when reported: G-013's status is outside the set until a person sets it.
    expect(now).not.toContain("G-011");
    expect(now).not.toContain("G-013");
    expect(now).toContain("- 1. [1.12] Trasa pierwszych dwóch godzin.");
    expect(now).toMatch(/Decyzje z 7 dni do 12\.12 \(2\):\n- 11\.12 · Tryb nieobecności.*\n- 10\.12 · Świeża decyzja \(10\.12\)\n/);
    expect(now).not.toContain("Stara decyzja");
  });

  it("takes the reference date from the newest decision, not from the clock", () => {
    const dir = registers();
    rej(dir, "index");
    expect(section(doc(dir, "rejestry-indeks.md"), "Teraz")).toContain("Decyzje z 7 dni do 11.12 (2):");
  });

  it("recomputes the index on every write", () => {
    const dir = registers();
    expect(rej(dir, "g-status", "G-011", "potwierdzone (12.12)").code).toBe(0);
    expect(section(doc(dir, "rejestry-indeks.md"), "Teraz")).toContain("- G-011 · S2 · potwierdzone · packages/engine ·");
    rej(dir, "g-status", "G-011", "w naprawie (12.12, fix/g011)");
    const now = section(doc(dir, "rejestry-indeks.md"), "Teraz");
    expect(now).toContain("Glitche w naprawie i w PR (2):");
    expect(now).toContain("- G-011 · S2 · w naprawie ·");
  });
});

describe("closed set of glitch statuses", () => {
  it("g-status refuses a value outside the set and names the allowed ones", () => {
    const dir = registers();
    const r = rej(dir, "g-status", "G-010", "naprawiane w PR #78");
    expect(r.code).not.toBe(0);
    expect(r.err).toContain("dozwolone na początku: zgłoszone, potwierdzone, w naprawie, w PR");
    expect(doc(dir, "glitches.md")).toBe(GLITCHES);
  });

  it("g-new refuses a status outside the set", () => {
    const dir = registers();
    const r = rej(dir, "g-new", "Nowy", "--waznosc", "S4", "--zasieg", "1", "--opis", "o", "--status", "nowe", "--pakiet", "sim");
    expect(r.code).not.toBe(0);
    expect(doc(dir, "glitches.md")).toBe(GLITCHES);
  });

  it("normalize maps the variants of the first word, keeps the rest, and is idempotent", () => {
    const dir = registers();
    const first = rej(dir, "normalize");
    expect(first.out).toContain("normalize: 2 zmienionych, 1 poza zbiorem");
    expect(first.out).toContain("G-013: kontrola w main");
    const once = doc(dir, "glitches.md");
    expect(once).toContain("- Status: zgłoszone (11.12)\n");
    expect(once).toContain("- Status: częściowo; część 1 scalona (#5); zostaje druga\n");
    expect(once).toContain("- Status: w PR #77; wcześniej: zgłoszone\n");
    expect(once.replace(/^- Status: .*$/gm, "")).toBe(GLITCHES.replace(/^- Status: .*$/gm, ""));
    expect(section(doc(dir, "rejestry-indeks.md"), "Teraz")).toContain("- G-011 · S2 · zgłoszone ·");
    expect(rej(dir, "normalize").out).toContain("normalize: 0 zmienionych, 1 poza zbiorem");
    expect(doc(dir, "glitches.md")).toBe(once);
  });
});

describe("docs/rejestry-indeks.md", () => {
  it("equals what `rej.py index` makes of the registers in the repo", () => {
    const r = rej(ROOT, "index", "--stdout");
    expect(r.code).toBe(0);
    // A register edited by hand: run `python3 -I tools/rejestry/rej.py index` and commit the index with it.
    expect(readFileSync(join(ROOT, "docs/rejestry-indeks.md"), "utf8")).toBe(r.out);
  });
});
