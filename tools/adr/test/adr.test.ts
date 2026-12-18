import { spawnSync } from "node:child_process";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { MAX_SECTIONS, answer } from "../src/sekcje.ts";

// ADR-0122 P12: one section of an ADR, a stage's table row with its sections, or the headings with
// their lines, on a small sample ADR.
const ADR = [
  "# ADR-9999: Próbny", // 1
  "", // 2
  "## Kontekst", // 3
  "Tło.", // 4
  "", // 5
  "## Etapy", // 6
  "| Etap | Zakres |", // 7
  "|---|---|", // 8
  "| B1 | pierwszy |", // 9
  "| B1a | drugi |", // 10
  "", // 11
  "### Wykonanie (B1, 1.12)", // 12
  "Zrobione B1.", // 13
  "```", // 14
  "## nie nagłówek w bloku kodu", // 15
  "```", // 16
  "#### Pomiar B1", // 17
  "Liczby.", // 18
  "", // 19
  "### Wykonanie (B1a, 2.12)", // 20
  "Zrobione B1a.", // 21
  "", // 22
  "## Konsekwencje", // 23
  "Koniec.", // 24
].join("\n");
const FILE = "docs/adr/9999-probny.md";
const ask = (q?: string) => answer(FILE, ADR, q);

describe("pnpm adr (ADR-0122 P12)", () => {
  it("lists the headings with their lines, skipping code fences", () => {
    expect(ask().lines).toEqual([
      `${FILE}: 24 linii, 7 nagłówków`,
      "1: # ADR-9999: Próbny",
      "3: ## Kontekst",
      "6: ## Etapy",
      "12: ### Wykonanie (B1, 1.12)",
      "17: #### Pomiar B1",
      "20: ### Wykonanie (B1a, 2.12)",
      "23: ## Konsekwencje",
    ]);
  });

  it("gives a stage's row and its sections as a whole word, not the longer stage's", () => {
    // „Pomiar B1” matches too, but lies inside „Wykonanie (B1…)”: printed once, as part of it.
    const r = ask("b1");
    expect(r.code).toBe(0);
    expect(r.lines).toEqual([
      `${FILE}:9 (wiersz tabeli)`,
      "| B1 | pierwszy |",
      "",
      `${FILE}:12-18`,
      ...ADR.split("\n").slice(11, 18),
    ]);
  });

  it("cuts a section at the next heading of its level or higher, without trailing blank lines", () => {
    expect(ask("kontekst").lines).toEqual([`${FILE}:3-4`, "## Kontekst", "Tło."]);
    const stages = ask("Etapy");
    expect(stages.lines[0]).toBe(`${FILE}:6-21`);
    expect(stages.lines.at(-1)).toBe("Zrobione B1a.");
  });

  it("falls back to a fragment of a heading, and lists too many matches instead of printing them", () => {
    expect(ask("Wykonanie (B1a").lines[0]).toBe(`${FILE}:20-21`);
    const many = answer(FILE, Array.from({ length: MAX_SECTIONS + 1 }, (_, i) => `## Wykonanie ${i}\nx`).join("\n"), "wykonanie");
    expect(many.code).toBe(1);
    expect(many.lines[0]).toContain(`pasuje do ${MAX_SECTIONS + 1} sekcji`);
    expect(many.lines.slice(1)).toEqual(["1: ## Wykonanie 0", "3: ## Wykonanie 1", "5: ## Wykonanie 2", "7: ## Wykonanie 3", "9: ## Wykonanie 4"]);
  });

  it("exits 1 when nothing matches", () => {
    const r = ask("B7");
    expect(r.code).toBe(1);
    expect(r.lines[0]).toMatch(/^adr: brak „B7”/);
  });

  it("runs as a command: help, a real ADR, a missing one", () => {
    const cli = (...a: string[]) => spawnSync("node", [join(resolve(import.meta.dirname, ".."), "src/adr.ts"), ...a], { encoding: "utf8" });
    expect(cli("--help").status).toBe(0);
    const toc = cli("1");
    expect(toc.status).toBe(0);
    expect(toc.stdout).toMatch(/^docs\/adr\/0001-[^:]+\.md: \d+ linii, \d+ nagłówków\n1: # ADR-0001/);
    const archived = cli("3");
    expect(archived.status).toBe(0);
    expect(archived.stdout).toMatch(/^docs\/adr\/archiwum\/0003-[^:]+\.md: \d+ linii/);
    expect(cli("9998").status).toBe(2);
    expect(cli().status).toBe(2);
  });
});
