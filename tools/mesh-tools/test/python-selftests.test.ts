import { execFile, spawnSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/*
 * The self-tests of the bakes' Python tools (G-1832): `tools/<tool>.py` run alone checks what its docstring
 * promises (ADR-0131: the whole glass range and nothing past it, the panes split at the B pillar), and
 * `tools/garments/` has its unittest. They ran by hand only; here each runs, exit code 0 or the test fails with
 * its stderr (the slow ones, `IN_CI_STEP`, in a step of CI). The interpreter is `SEKI_PYTHON` (CI: Python 3.13
 * with numpy and Pillow pinned in `python-requirements.txt`, apart from the runner's `python3`, so the Blender
 * tests of tools/blender stay skipped) or `python3`. In CI a missing numpy fails; elsewhere it skips.
 */
const TOOLS = fileURLToPath(new URL("../../", import.meta.url));
const ROOT = join(TOOLS, "..");
const PYTHON = process.env.SEKI_PYTHON || "python3";
const ready = spawnSync(PYTHON, ["-I", "-c", "import numpy, PIL"], { encoding: "utf8" }).status === 0;

/** Tools run alone that have no self-test, with why: they bake from sources out of the repo or need Blender. */
const NO_SELF_TEST: Readonly<Record<string, string>> = {
  "audio_levels.py": "measures recordings with ffmpeg and prints a table, nothing to check",
  "city_blender.py": "builds the room detail in Blender (`blender` on the path)",
  "city_kit.py": "builds city-kit.glb from CC0 kits downloaded out of the repo",
  "crowd_trial.py": "needs scipy, which CI has not; the file it bakes is checked in packages/engine/test/crowd-trial.test.ts",
  "melee_obj.py": "cuts OBJs out of a downloaded Quaternius pack",
};

/**
 * Self-tests that run in CI past this test, with why: the job "Typecheck, lint, ..." of `ci.yml` runs them with the
 * same Python (the last test here checks that it does). Blender or data out of the repo: none needs them (20.12).
 */
const IN_CI_STEP: Readonly<Record<string, string>> = {
  "city_vehicle_closeups.py": "two bakes of every vehicle through 44 runs of meshoptimizer, about 5 s: over half a new test's limit in CI",
};

const MAIN = /^if __name__ == '__main__':/m;
const sources = readdirSync(TOOLS).filter((f) => f.endsWith(".py")).sort().map((f) => ({ file: f, text: readFileSync(join(TOOLS, f), "utf8") }));
const runnable = sources.filter((s) => MAIN.test(s.text));
const selfTests = runnable.filter((s) => /self-test/.test(s.text));

interface Run { code: number | null; out: string }

/** One run of the interpreter; its exit code and the ends of its output for the failure's message. */
function run(args: string[], cwd = ROOT): Promise<Run> {
  return new Promise((done) => {
    execFile(PYTHON, args, { cwd, encoding: "utf8", maxBuffer: 1 << 24, timeout: 120_000 }, (err, stdout, stderr) => {
      done({ code: err ? (typeof err.code === "number" ? err.code : null) : 0, out: `${stdout.slice(-2000)}\n${stderr.slice(-4000)}` });
    });
  });
}

/**
 * The run of a self-test, one at a time (about 0.2 s each, the close-ups' two bakes about 5 s). `-I` where the
 * docstring runs the tool so; the tools that import their neighbours in tools/ (docstring without `-I`) get
 * `-E -s`: no environment, no user site, the script's directory on the path.
 */
const argsOf = (name: string): string[] => {
  if (name === "garments") return ["-I", "-m", "unittest", "discover", "-s", join(TOOLS, "garments"), "-p", "test_*.py"];
  const s = selfTests.find((t) => t.file === name)!;
  return [...(s.text.includes(`python3 -I tools/${name}`) ? ["-I"] : ["-E", "-s"]), join(TOOLS, name)];
};

describe("the bakes' Python tools (G-1832)", () => {
  it("every tool run alone has a self-test or a reason why not", () => {
    const missing = runnable.filter((s) => !selfTests.includes(s) && !(s.file in NO_SELF_TEST)).map((s) => s.file);
    expect(missing, "a tool with `__main__` and no self-test: add one or its reason to NO_SELF_TEST").toEqual([]);
    expect(Object.keys(NO_SELF_TEST).filter((f) => !runnable.some((s) => s.file === f))).toEqual([]);
    expect(selfTests.map((s) => s.file)).toContain("city_vehicle_glass.py");
  });

  it("leaves to a CI step only self-tests that ci.yml runs", () => {
    const ci = readFileSync(join(ROOT, ".github/workflows/ci.yml"), "utf8");
    for (const f of Object.keys(IN_CI_STEP)) {
      expect(selfTests.map((s) => s.file)).toContain(f);
      expect(ci).toContain(`\${{ steps.python.outputs.python-path }} -I tools/${f}`);
    }
  });

  it("has numpy and Pillow in CI", () => {
    expect(ready || !process.env.CI, `${PYTHON} has no numpy or Pillow: CI installs them (python-requirements.txt, SEKI_PYTHON)`).toBe(true);
  });

  describe.skipIf(!ready)("self-tests, exit code 0", () => {
    it.each([...selfTests.map((s) => s.file).filter((f) => !(f in IN_CI_STEP)), "garments"])("%s", async (name) => {
      const r = await run(argsOf(name));
      expect(r.code, r.out).toBe(0);
    });
  });
});
