import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { parseArgs, stepIndex, STEPS } from "../src/steps.ts";

// ADR-0122 P18: `pnpm map:przelicz` on dummy commands. A dummy `pnpm` in PATH and a dummy `tools/bake-fixpoint.sh`
// in a temporary root write each call to a file; a dummy SEKI_HEAVY writes its own line before running the step.
const CLI = resolve(import.meta.dirname, "../src/przelicz.ts");
const ORDER = ["osm:build", "map:bake:terrain", "osm:props", "map:bake", "bake-fixpoint", "test-tablic"];
const dirs: string[] = [];

const script = (file: string, body: string): void => {
  writeFileSync(file, `#!/bin/sh\n${body}\n`);
  chmodSync(file, 0o755);
};

const run = (args: string[], fail = ""): { code: number | null; out: string; err: string; calls: string[]; root: string } => {
  const root = mkdtempSync(join(tmpdir(), "map-przelicz-"));
  dirs.push(root);
  mkdirSync(join(root, "bin"));
  mkdirSync(join(root, "tools"));
  const calls = join(root, "calls.txt");
  writeFileSync(calls, "");
  script(join(root, "bin/heavy"), `echo "heavy" >> "$CALLS"\nexec "$@"`);
  // Forty lines of output, so the tail shows the last ones only; the step named in FAIL exits 7.
  const noisy = (name: string): string =>
    `echo "${name}" >> "$CALLS"\nfor i in $(seq 1 40); do echo "${name} linia $i"; done\n[ -n "$FAIL" ] && [ "$FAIL" = "${name}" ] && exit 7\nexit 0`;
  script(join(root, "bin/pnpm"), `step="$2"; [ "$1" = exec ] && step=test-tablic\n${noisy("$step")}`);
  script(join(root, "tools/bake-fixpoint.sh"), noisy("bake-fixpoint"));
  const env = { ...process.env, PATH: `${join(root, "bin")}:${process.env.PATH}`, SEKI_HEAVY: join(root, "bin/heavy"), CALLS: calls, FAIL: fail };
  const r = spawnSync(process.execPath, [CLI, ...args], { cwd: root, env, encoding: "utf8" });
  const lines = readFileSync(calls, "utf8").trim().split("\n").filter(Boolean);
  return { code: r.status, out: r.stdout, err: r.stderr, calls: lines, root };
};

afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

describe("map:przelicz (ADR-0122 P18)", () => {
  it("runs the six steps in order, each through the heavy wrapper, and ends with a table", () => {
    const r = run([]);
    expect(r.err).toBe("");
    expect(r.code).toBe(0);
    expect(r.calls).toEqual(ORDER.flatMap((s) => ["heavy", s]));
    for (const s of ORDER) expect(r.out).toMatch(new RegExp(`^${s} +0  \\d+\\.\\d s$`, "m"));
    const log = join(r.root, "reports/map-przelicz/1-osm-build.log");
    expect(readFileSync(log, "utf8")).toContain("osm:build linia 40");
    expect(readFileSync(join(r.root, "reports/map-przelicz/map-przelicz.txt"), "utf8")).toMatch(/^test-tablic +0/m);
  });

  it("stops on the first failing step with the tail of its log, code 1 and the command to resume", () => {
    const r = run(["--tail", "5", "--out", "logi"], "osm:props");
    expect(r.code).toBe(1);
    expect(r.calls).toEqual(["heavy", "osm:build", "heavy", "map:bake:terrain", "heavy", "osm:props"]);
    expect(r.out).toMatch(/^osm:props +7 {2}/m);
    expect(r.out).toMatch(/^map:bake +- {2}pominięty$/m);
    expect(r.out).toMatch(/^test-tablic +- {2}pominięty$/m);
    expect(r.out).toContain("osm:props linia 40");
    expect(r.out).toContain("osm:props linia 36");
    expect(r.out).not.toContain("osm:props linia 35");
    expect(r.out).toContain("pnpm map:przelicz --od osm:props");
    const json = JSON.parse(readFileSync(join(r.root, "logi/map-przelicz.json"), "utf8"));
    expect(json.failed).toBe("osm:props");
    expect(existsSync(join(r.root, "logi/4-map-bake.log"))).toBe(false);
  });

  it("resumes from a step by name or number", () => {
    expect(run(["--od", "bake-fixpoint"]).calls).toEqual(["heavy", "bake-fixpoint", "heavy", "test-tablic"]);
    const r = run(["--od", "4"], "bake-fixpoint");
    expect(r.code).toBe(1);
    expect(r.calls).toEqual(["heavy", "map:bake", "heavy", "bake-fixpoint"]);
    expect(r.out).toMatch(/^osm:build +- {2}pominięty$/m);
  });

  it("refuses an unknown step or argument with code 2", () => {
    for (const args of [["--od", "osm:bild"], ["--od", "7"], ["--od"], ["--wszystko"], ["--tail", "-1"]]) {
      const r = run(args);
      expect(r.code, args.join(" ")).toBe(2);
      expect(r.err).toMatch(/^map:przelicz: /);
      expect(r.calls).toEqual([]);
    }
  });

  it("knows the steps of glitch-fixer.md and merge-main.sh by name and number", () => {
    expect(STEPS.map((s) => s.name)).toEqual(ORDER);
    expect(stepIndex("map:bake")).toBe(3);
    expect(stepIndex("1")).toBe(0);
    expect(stepIndex("0")).toBeNull();
    expect(parseArgs(["--od", "test-tablic"]).from).toBe(5);
  });

  it("answers --help with code 0, a sentence first, then the syntax, input, output and codes", () => {
    const r = run(["--help"]);
    expect(r.code).toBe(0);
    const [first, ...rest] = r.out.split("\n");
    expect(first).toMatch(/^[A-ZŁŚŻ].+\.$/);
    for (const k of ["Składnia:", "Wejście:", "Wyjście:", "Kody:"]) expect(rest.join("\n")).toContain(k);
    expect(r.calls).toEqual([]);
  });
});
