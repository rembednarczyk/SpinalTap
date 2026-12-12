import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
// @ts-expect-error plain ESM script without types
import { lineProblems, MAX } from "../nowy.mjs";

// ADR-0122 P16: `pnpm changelog:nowy` writes changelog.d/<date>-<slug>.md in the current directory, code 2 with
// the reason for a line against changelog.d/README.md, code 3 for a name taken; run as the process the agents call.
const NOWY = resolve(import.meta.dirname, "../nowy.mjs");
const GOOD = "Kościoły bez wieży nie dostają już zmyślonych wież, Cicha 3–8 wraca (G-215).";
const dirs: string[] = [];

const run = (args: string[]): { code: number | null; out: string; err: string; dir: string } => {
  const dir = mkdtempSync(join(tmpdir(), "changelog-nowy-"));
  dirs.push(dir);
  mkdirSync(join(dir, "changelog.d"));
  const r = spawnSync(process.execPath, [NOWY, ...args], { cwd: dir, encoding: "utf8" });
  return { code: r.status, out: r.stdout, err: r.stderr, dir };
};

afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

describe("changelog:nowy (ADR-0122 P16)", () => {
  it("writes the line into changelog.d/<date>-<slug>.md and prints the path", () => {
    const r = run(["g215-wieze", GOOD, "--data", "2026-12-12", "--typ", "fix"]);
    expect(r.err).toBe("");
    expect(r.code).toBe(0);
    expect(r.out.trim()).toBe("changelog.d/2026-12-12-g215-wieze.md");
    expect(readFileSync(join(r.dir, r.out.trim()), "utf8")).toBe(`${GOOD}\n`);
  });

  it("dates the file today without --data", () => {
    const r = run(["wpis", GOOD]);
    expect(r.code).toBe(0);
    expect(r.out.trim()).toMatch(/^changelog\.d\/\d{4}-\d{2}-\d{2}-wpis\.md$/);
  });

  it("keeps the lines of the README (ADR, PR number, en dash in a range)", () => {
    expect(lineProblems("Szyldy lokali z nazwami 2077 (ADR-0064 etap 4).")).toEqual([]);
    expect(lineProblems("Okno postaci zmniejsza się, gdy lista amunicji wypycha przycisk (#411).")).toEqual([]);
    expect(lineProblems(GOOD)).toEqual([]);
  });

  it.each([
    ["an em dash", "Kościoły bez wieży — nie dostają wież (G-215).", /myślnik em/],
    ["a dash in front", "- Kościoły bez wieży nie dostają wież (G-215).", /na początku/],
    ["no number in brackets", "Kościoły bez wieży nie dostają już zmyślonych wież.", /brak numeru/],
    ["a number outside brackets", "Kościoły bez wieży nie dostają już wież, G-215.", /brak numeru/],
    ["no full stop", "Kościoły bez wieży nie dostają już wież (G-215)", /brak kropki/],
    ["a lower-case start", "kościoły bez wieży nie dostają już wież (G-215).", /małej litery/],
    ["two lines", "Kościoły bez wieży (G-215).\nDruga linia (G-216).", /nowej linii/],
    ["too short", "Wieże (G-1).", /za krótka/],
    ["too long", `Kościoły ${"bez wieży ".repeat(45)}(G-215).`, /za długa/],
  ])("refuses %s with code 2 and the reason", (_name, line, reason) => {
    const r = run(["wpis", line, "--data", "2026-12-12"]);
    expect(r.code).toBe(2);
    expect(r.err).toMatch(reason);
    expect(r.out).toBe("");
  });

  it("measures the limit on the line", () => {
    const at = `Wieże ${"a".repeat(MAX - 15)} (G-215).`;
    expect(at.length).toBe(MAX);
    expect(lineProblems(at)).toEqual([]);
    expect(lineProblems(at.replace("Wieże ", "Wieże a"))).toEqual([expect.stringMatching(/za długa/)]);
  });

  it.each([
    ["a bad slug", ["Wieze_Kosciolow", GOOD]],
    ["a type no player sees", ["wpis", GOOD, "--typ", "refactor"]],
    ["an unknown type", ["wpis", GOOD, "--typ", "feature"]],
    ["a bad date", ["wpis", GOOD, "--data", "12.12.2026"]],
    ["a missing line", ["wpis"]],
    ["an unknown option", ["wpis", GOOD, "--force"]],
  ])("refuses %s with code 2", (_name, args) => {
    const r = run(args);
    expect(r.code).toBe(2);
    expect(r.err).toMatch(/^changelog:nowy: /m);
  });

  it("keeps an existing file and exits 3", () => {
    const r = run(["wpis", GOOD, "--data", "2026-12-12"]);
    writeFileSync(join(r.dir, "changelog.d/2026-12-12-wpis.md"), "Stara linia (G-1).\n");
    const again = spawnSync(process.execPath, [NOWY, "wpis", GOOD, "--data", "2026-12-12"], { cwd: r.dir, encoding: "utf8" });
    expect(again.status).toBe(3);
    expect(again.stderr).toMatch(/już istnieje/);
    expect(readFileSync(join(r.dir, "changelog.d/2026-12-12-wpis.md"), "utf8")).toBe("Stara linia (G-1).\n");
  });

  it("answers --help with code 0, a sentence first, then the syntax, input, output and codes", () => {
    const r = run(["--help"]);
    expect(r.code).toBe(0);
    const [first, ...rest] = r.out.split("\n");
    expect(first).toMatch(/^[A-ZŁŚŻ].+\.$/);
    for (const k of ["Składnia:", "Wejście:", "Wyjście:", "Kody:"]) expect(rest.join("\n")).toContain(k);
  });
});
