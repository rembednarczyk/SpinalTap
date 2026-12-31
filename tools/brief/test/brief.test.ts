import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

// ADR-0122 P19: `python3 -I tools/brief/brief.py <rola> <pola.json>` on sample fields; every brief has the fixed
// sections and the start budget of its role's definition, a role with no definition is refused with code 2.
const BRIEF = resolve(import.meta.dirname, "../brief.py");
const PAD = "/tmp/scratchpad";
const FIELDS = {
  tytul: "ADR-0122 E12, changelog:nowy",
  zadanie: "adr0122-e12",
  scratchpad: PAD,
  galaz: "feat/adr0122-e12",
  cel: ["**P16** `pnpm changelog:nowy` tworzy wpis.", "Test pada przy zepsutej mierze."],
  wejscia: ["`docs/adr/0122-procedury-zamiast-tokenow.md`, P16"],
  warunki: ["test strumienia bez zbędnego pobrania"],
  uwagi: ["komentarz `leave` do poprawy"],
  narzedzia: ["`pnpm lublin:pomiary --ref origin/main`"],
  kolizje: "brak: merge-tree z #1926 i #1932 bez konfliktu, inne pliki",
};
const dirs: string[] = [];

const run = (role: string, fields: unknown, extra: string[] = []): { code: number | null; out: string; err: string; dir: string } => {
  const dir = mkdtempSync(join(tmpdir(), "brief-"));
  dirs.push(dir);
  const file = join(dir, "pola.json");
  writeFileSync(file, typeof fields === "string" ? fields : JSON.stringify(fields));
  const r = spawnSync("python3", ["-I", BRIEF, role, file, ...extra], { encoding: "utf8" });
  return { code: r.status, out: r.stdout, err: r.stderr, dir };
};

afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

describe("brief.py (ADR-0122 P19)", () => {
  it("gives an author every fixed section, the task's fields and the start budget of the role", () => {
    const r = run("feature-builder", FIELDS);
    expect(r.err).toBe("");
    expect(r.code).toBe(0);
    for (const h of ["# Brief: ADR-0122 E12", "## Cel", "## Wejścia", "## Warunki z weryfikacji", "## Narzędzia", "## Zasady", "## Bramki", "## Oddanie"]) expect(r.out).toContain(h);
    expect(r.out).toContain("Rola: feature-builder. Gałąź `feat/adr0122-e12` od `origin/main`.");
    expect(r.out).toContain("Budżet startu 30 tys. tokenów.");
    expect(r.out).toContain(`Raport: \`${PAD}/adr0122-e12-raport.md\``);
    expect(r.out).toContain(`pnpm gates --out ${PAD}/adr0122-e12-gates\` (typecheck, lint, testy samej zmiany; resztę liczy CI na PR-ze)`);
    expect(r.out).toContain(`pnpm gates --wait ${PAD}/adr0122-e12-gates`);
    expect(r.out).toContain("- warunek: test strumienia bez zbędnego pobrania");
    expect(r.out).toContain("- uwaga: komentarz `leave` do poprawy");
    expect(r.out).toContain("- **P16** `pnpm changelog:nowy` tworzy wpis.");
    expect(r.out).toContain("docs/agenci-zasady.md");
    expect(r.out).toContain("Limit ok. 25 plików");
    expect(r.out).toContain("ostatnim commicie `docs:`");
    expect(r.out).toContain("1,5 tys. znaków");
    expect(r.out).toContain("## Kolizje z otwartymi PR-ami\n- brak: merge-tree z #1926 i #1932 bez konfliktu, inne pliki\n");
    expect(r.out).toContain("osobnej sekcji „Wykonanie”");
    expect(r.out).toMatch(/Czekanie najwyżej 270 s w jednym wywołaniu/);
    expect(r.out).toMatch(/Czytasz deklaracje, nie pliki: `pnpm kod/);
    expect(r.out).toMatch(/Po ok\. 100 turach commitujesz/);
    expect(r.out.trimEnd().split("\n").at(-1)).toBe("Nie kończ, dopóki każda bramka, pomiar i sprawdzenie nie da wyniku. Nie kończ tury z „czekam na wynik”.");
  });

  it("takes the budget from each role's definition and the verifier's own sections", () => {
    expect(run("lublin-rozrost", FIELDS).out).toContain("Budżet startu 40 tys. tokenów.");
    const v = run("change-verifier", FIELDS);
    expect(v.code).toBe(0);
    expect(v.out).toContain("Budżet startu 20 tys. tokenów.");
    expect(v.out).toContain("Werdykt PRZYJĘTE albo NIE PRZYJĘTE.");
    expect(v.out).not.toContain("--skip test:rerun");
    expect(v.out).toContain("## Bramki");
    const { galaz: _g, ...noBranch } = FIELDS;
    const hunter = run("glitch-hunter", noBranch);
    expect(hunter.code).toBe(0);
    expect(hunter.out).toContain("Tylko czytasz i mierzysz");
    expect(hunter.out).not.toContain("## Bramki");
    expect(hunter.out).toContain("## Oddanie");
  });

  it("leaves out optional sections the fields do not have", () => {
    const r = run("glitch-fixer", { tytul: "G-1", zadanie: "g1", scratchpad: PAD, galaz: "fix/g1", cel: "Poprawka G-1.", kolizje: "brak", paczka: "sam: rej.py paczka bez kandydatów" });
    expect(r.code).toBe(0);
    expect(r.out).toContain("## Cel\n- Poprawka G-1.\n");
    expect(r.out).not.toContain("## Warunki z weryfikacji");
    expect(r.out).not.toContain("--pkgs");
  });

  it("puts the package of dependent glitches in a fixer's brief only (22.12)", () => {
    const paczka = "G-010 i G-011: ta sama funkcja blow()";
    expect(run("glitch-fixer", { ...FIELDS, paczka }).out).toContain(`## Paczka\n- ${paczka}\n`);
    expect(run("feature-builder", FIELDS).out).not.toContain("## Paczka");
  });

  it("writes to --out and prints the path", () => {
    const first = run("feature-builder", FIELDS);
    const file = join(first.dir, "brief.md");
    const r = spawnSync("python3", ["-I", BRIEF, "feature-builder", join(first.dir, "pola.json"), "--out", file], { encoding: "utf8" });
    expect(r.status).toBe(0);
    expect(r.stdout.trim()).toBe(file);
    expect(readFileSync(file, "utf8")).toBe(first.out);
  });

  it.each([
    ["a role with no definition", "nie-ma-roli", FIELDS, /bez definicji/],
    ["a role with no start budget", "orchestrator", FIELDS, /Budżet startu/],
    ["a missing goal", "feature-builder", { ...FIELDS, cel: [] }, /brak pola cel/],
    ["a missing branch of an author", "feature-builder", { ...FIELDS, galaz: "" }, /brak pola galaz/],
    ["an author's brief without the check against open PRs (20.12)", "glitch-fixer", { ...FIELDS, kolizje: " " }, /brak pola kolizje/],
    ["a fixer's brief without the package (22.12)", "glitch-fixer", FIELDS, /brak pola paczka/],
    ["a package of one glitch without a reason", "glitch-fixer", { ...FIELDS, paczka: "G-010, G-010" }, /co najmniej dwa ID/],
    ["a relative scratchpad", "feature-builder", { ...FIELDS, scratchpad: "scratchpad" }, /pełna ścieżka/],
    ["bad JSON", "feature-builder", "{ cel:", /nie czytam/],
  ])("refuses %s with code 2 and the reason", (_name, role, fields, reason) => {
    const r = run(role, fields);
    expect(r.code).toBe(2);
    expect(r.err).toMatch(reason);
    expect(r.out).toBe("");
  });

  it("answers --help with code 0, a sentence first, then the syntax, input, output and codes", () => {
    const r = spawnSync("python3", ["-I", BRIEF, "--help"], { encoding: "utf8" });
    expect(r.status).toBe(0);
    const [first, ...rest] = r.stdout.split("\n");
    expect(first).toMatch(/^[A-ZŁŚŻ].+\.$/);
    for (const k of ["Składnia:", "Wejście:", "Wyjście:", "Kody:"]) expect(rest.join("\n")).toContain(k);
  });
});
