import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it, vi } from "vitest";
import { HELP, parseArgs } from "../src/args.ts";
import { digest, plain } from "../src/json.ts";
import { outcome } from "../src/outcome.ts";
import { outputs, runProbe } from "../src/probe.ts";
import { ROOT, WORKERS, command, main } from "../src/sonda.ts";

const FIX = join(ROOT, "tools/sonda/test/fixtures");
const dirs: string[] = [];
const tmp = (): string => {
  const d = mkdtempSync(join(tmpdir(), "sonda-test-"));
  dirs.push(d);
  return d;
};
afterAll(() => {
  for (const d of dirs) rmSync(d, { recursive: true, force: true });
});

/** `main` with its printed lines caught. */
const cli = (argv: string[]): { code: number; out: string } => {
  const lines: string[] = [];
  const log = vi.spyOn(console, "log").mockImplementation((s: string) => void lines.push(s));
  const err = vi.spyOn(console, "error").mockImplementation((s: string) => void lines.push(s));
  try {
    return { code: main(argv, ROOT), out: lines.join("\n") };
  } finally {
    log.mockRestore();
    err.mockRestore();
  }
};

describe("pnpm sonda: arguments (ADR-0122 P14)", () => {
  it("answers --help in the P11 form: a sentence, then syntax, input, output, codes", () => {
    const r = cli(["--help"]);
    expect(r.code).toBe(0);
    expect(r.out).toBe(HELP);
    expect(HELP.split("\n")[0]).toMatch(/^pnpm sonda: .+\.$/);
    for (const part of ["Składnia:", "Wejście:", "Wyjście:", "Kody:"]) expect(HELP).toContain(part);
  });

  it("refuses a missing file, a test's name, a probe among the repository's tests and a bad limit with code 2", () => {
    const d = tmp();
    const named = join(d, "x.test.ts");
    writeFileSync(named, "export default () => ({});\n");
    expect(cli([]).code).toBe(2);
    expect(cli([join(d, "brak.ts")]).out).toMatch(/brak pliku/);
    expect(cli([named]).out).toMatch(/nazwa testu/);
    expect(() => parseArgs(["packages/sim/test/helpers.ts"], ROOT, ROOT)).toThrow(/katalogu testów repo/);
    expect(cli([join(FIX, "jazda.sonda.ts"), "--timeout", "0"]).code).toBe(2);
    expect(cli([join(FIX, "jazda.sonda.ts"), "--nie-ma"]).code).toBe(2);
  });

  it("takes the output beside the probe by default and runs Vitest under the lock, timeout and the repository's config", () => {
    const a = parseArgs([join(FIX, "jazda.sonda.ts"), "--timeout=30"], ROOT, "/");
    expect(a.out).toBe(FIX);
    const cmd = command(a);
    expect(cmd.join(" ")).toMatch(/(seki-heavy|heavy\.sh) timeout -k \d+ 30 pnpm exec vitest run --config tools\/sonda\/src\/sonda\.config\.ts$/);
    expect(command({ ...a, lock: false })[0]).toBe("timeout");
    expect(WORKERS).toBe(2);
  });
});

describe("pnpm sonda: the result", () => {
  it("keeps NaN, Infinity, a Map and a Set visible in the JSON and digests the top level in a line", () => {
    expect(plain({ a: Number.NaN, b: -Infinity, m: new Map([[1, 2.34567]]), s: new Set([1]), n: 1.23456 }, 2)).toEqual({ a: "NaN", b: "-Infinity", m: { "1": 2.35 }, s: [1], n: 1.23 });
    expect(digest({ n: 3, lista: [1, 2], obj: { a: 1, b: 2 }, t: "x".repeat(40) })).toBe(`n=3, lista[2], obj{2}, t=${"x".repeat(21)}...`);
  });

  it("writes the stack of a probe that throws and exits 1 with at most 20 lines of it", async () => {
    const out = tmp();
    const file = join(FIX, "rzuca.sonda.ts");
    await expect(runProbe(file, out)).rejects.toThrow(/celowy błąd/);
    const o = outputs(out, "rzuca");
    expect(existsSync(o.json)).toBe(false);
    const r = outcome({ name: "rzuca", exit: 1, wallMs: 1500, timeoutS: 600 }, o);
    expect(r.code).toBe(1);
    expect(r.lines.join("\n")).toMatch(/rzuciła po 1,5 s[\s\S]*celowy błąd[\s\S]*glebiej/);
    expect(r.lines.length).toBeLessThanOrEqual(21);
  });

  it("refuses a result that is no object", async () => {
    const out = tmp();
    await expect(runProbe(join(FIX, "tablica.sonda.ts"), out)).rejects.toThrow(/sonda zwraca obiekt \(zwróciła tablicę\)/);
    expect(outcome({ name: "tablica", exit: 1, wallMs: 10, timeoutS: 600 }, outputs(out, "tablica")).code).toBe(1);
  });

  it("tells a run killed at the limit (4) from one that failed before the probe (1, the log's tail)", () => {
    const out = tmp();
    const o = outputs(out, "x");
    writeFileSync(o.log, `${Array.from({ length: 50 }, (_, i) => `linia ${i}`).join("\n")}\n`);
    expect(outcome({ name: "x", exit: 124, wallMs: 3000, timeoutS: 3 }, o).code).toBe(4);
    const failed = outcome({ name: "x", exit: 1, wallMs: 3000, timeoutS: 3 }, o);
    expect(failed.code).toBe(1);
    expect(failed.lines.slice(1)).toEqual(Array.from({ length: 20 }, (_, i) => `linia ${i + 30}`));
  });
});

// The whole command, Vitest and all, without the lock (a gate's run holds it already).
describe("pnpm sonda: the run", () => {
  it("runs a sample probe from outside the repository (a car 2 s on level ground) into JSON of the expected shape", () => {
    const d = tmp();
    const file = join(d, "jazda.sonda.ts");
    writeFileSync(file, readFileSync(join(FIX, "jazda.sonda.ts")));
    const r = cli([file, "--out", join(d, "wynik"), "--no-lock", "--timeout", "240"]);
    expect(r.out).toMatch(/^sonda: jazda: ok, sonda \d+,\d s, razem \d+,\d s; nazwa=jazda, model=sedan, kroki=120, start\{10\}, koniec\{10\}, brak=NaN; wynik /);
    expect(r.code).toBe(0);
    const json = JSON.parse(readFileSync(join(d, "wynik", "jazda.json"), "utf8")) as { kroki: number; start: Record<string, number>; koniec: Record<string, number>; brak: string };
    expect(Object.keys(json.koniec)).toEqual(["x", "y", "z", "predkosc", "kmh", "up", "pitch", "roll", "bieg", "hash"]);
    expect(json.kroki).toBe(120);
    expect(json.start.predkosc).toBe(0);
    expect(json.koniec.predkosc).toBeGreaterThan(5);
    expect(json.koniec.z).toBeGreaterThan(5);
    expect(json.koniec.up).toBeGreaterThan(0.99);
    expect(json.brak).toBe("NaN");
  }, 240_000);

  it("stops a probe at its time limit with code 4", () => {
    const d = tmp();
    const r = cli([join(FIX, "wisi.sonda.ts"), "--out", d, "--no-lock", "--timeout", "2"]);
    expect(r.out).toMatch(/^sonda: wisi: limit czasu 2 s/);
    expect(r.code).toBe(4);
    expect(existsSync(join(d, "wisi.json"))).toBe(false);
  }, 60_000);
});
