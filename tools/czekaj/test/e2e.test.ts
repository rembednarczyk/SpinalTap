import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { firstLine, summarize, summaryText, verdictOf, type PwReport, type RunFacts } from "../src/e2e.ts";

/**
 * The summary of an e2e run (ADR-0122 P17) on a saved Playwright JSON report: two specs with a
 * passed, a flaky (green on its retry), a skipped and a failed test (red on both tries), made by
 * Playwright 1.63 with `retries: 1` and no browser. No browser runs here either.
 */

const FIXTURE = join(import.meta.dirname, "fixtures/playwright.json");
const report = JSON.parse(readFileSync(FIXTURE, "utf8")) as PwReport;
const facts: RunFacts = { commit: "abc1234", port: "4321", loadStart: "1.20", loadEnd: "3.40", seconds: 61.7, exitCode: 1, args: ["e2e/alfa.spec.ts", "e2e/beta.spec.ts"] };

const dir = mkdtempSync(join(tmpdir(), "czekaj-e2e-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("the e2e summary", () => {
  it("reads each spec's result, time, retries and tests from the report", () => {
    const s = summarize(report, facts);
    expect(s.specs.map((r) => [r.spec, r.result, r.retries, r.passed, r.flaky, r.failed, r.skipped])).toEqual([
      ["alfa.spec.ts", "niestabilny", 1, 1, 1, 0, 1],
      ["beta.spec.ts", "czerwony", 1, 1, 0, 1, 0],
    ]);
    for (const r of s.specs) expect(r.seconds).toBeGreaterThanOrEqual(0);
    expect(s.failed).toEqual([{ test: "beta.spec.ts > rysuje kadr", error: "Error: suma klatek" }]);
    expect(s.errors).toEqual([]);
  });

  it("says red on a failed spec and green only with every spec green and exit 0", () => {
    const red = summarize(report, facts);
    expect(verdictOf(red)).toBe("e2e: CZERWONE (specy 1/2, testy 3/4, niestabilne 1, kod 1, 62 s)");
    const onlyAlfa: PwReport = { suites: [report.suites![0]!], errors: [] };
    expect(verdictOf(summarize(onlyAlfa, { ...facts, exitCode: 0 }))).toMatch(/^e2e: ZIELONE \(specy 1\/1, testy 2\/2, niestabilne 1, kod 0/);
    expect(verdictOf(summarize(onlyAlfa, { ...facts, exitCode: 1 }))).toMatch(/^e2e: CZERWONE/);
  });

  it("writes the facts first, the table, the failures and the verdict last", () => {
    const lines = summaryText(summarize(report, facts)).trimEnd().split("\n");
    expect(lines[0]).toBe("e2e: commit abc1234, port 4321, load 1.20 -> 3.40, e2e/alfa.spec.ts e2e/beta.spec.ts");
    expect(lines[1]).toMatch(/^spec\s+wynik\s+czas\s+ponowienia\s+testy/);
    expect(lines[2]).toMatch(/^alfa\.spec\.ts\s+niestabilny\s+[\d.]+ s\s+1\s+2\/2 \(pominięte 1\)$/);
    expect(lines[3]).toMatch(/^beta\.spec\.ts\s+czerwony\s+[\d.]+ s\s+1\s+1\/2$/);
    expect(lines).toContain("  beta.spec.ts > rysuje kadr: Error: suma klatek");
    expect(lines.at(-1)).toMatch(/^e2e: CZERWONE/);
  });

  it("names a run without a report (cut short, the server did not start) and Playwright's own errors", () => {
    const none = summarize(null, { ...facts, exitCode: 3 });
    expect(none.specs).toEqual([]);
    expect(none.errors[0]).toMatch(/^brak raportu Playwrighta/);
    expect(verdictOf(none)).toMatch(/^e2e: CZERWONE \(specy 0\/0, testy 0\/0, kod 3/);
    const server = summarize({ suites: [], errors: [{ message: "\u001b[31mError: Timed out waiting 120000ms from config.webServer.\u001b[39m\n at x" }] }, facts);
    expect(server.errors).toEqual(["Error: Timed out waiting 120000ms from config.webServer."]);
  });

  it("keeps the first meaningful line of an error, short", () => {
    expect(firstLine("\n\n  Error: a\nb")).toBe("Error: a");
    expect(firstLine(undefined)).toBe("(bez komunikatu)");
    expect(firstLine("x".repeat(300))).toHaveLength(160);
  });

  it("writes e2e.txt and e2e.json through the command that tools/e2e.sh calls", () => {
    writeFileSync(join(dir, "playwright.json"), readFileSync(FIXTURE));
    const cli = join(import.meta.dirname, "../src/e2e-cli.ts");
    const args = ["--out", dir, "--kod", "1", "--port", "4321", "--commit", "abc1234", "--load-start", "1.20", "--start", String(Date.now() / 1000 - 5), "--", "e2e/beta.spec.ts"];
    const r = spawnSync(process.execPath, [cli, ...args], { encoding: "utf8" });
    expect(r.status).toBe(0);
    expect(r.stdout.trimEnd().split("\n").at(-1)).toMatch(/^e2e: CZERWONE \(specy 1\/2, testy 3\/4, niestabilne 1, kod 1, [5-9] s\)$/);
    expect(readFileSync(join(dir, "e2e.txt"), "utf8")).toBe(r.stdout);
    const json = JSON.parse(readFileSync(join(dir, "e2e.json"), "utf8")) as { exitCode: number; port: string; specs: unknown[]; log: string };
    expect(json).toMatchObject({ exitCode: 1, port: "4321", log: join(dir, "e2e.log") });
    expect(json.specs).toHaveLength(2);
    expect(existsSync(join(dir, "e2e.json.tmp"))).toBe(false);
    expect(spawnSync(process.execPath, [cli, "--kod", "1"], { encoding: "utf8" }).status).toBe(2);
  });
});
