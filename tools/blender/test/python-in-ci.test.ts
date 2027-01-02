import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import { hasPython } from "./python.ts";

/*
 * The Python tests of the figures' generators really run in CI (G-2397): each `test_*.py` of `tools/blender` is started by a test here or by the job
 * "Models in Python" of `ci.yml`, or stands below with the reason why not. Until 2.01 CI left them all out and was green.
 */
const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const read = (path: string): string => readFileSync(join(ROOT, path), "utf8");

/** Python tests only a person runs, and why. Seconds are of a GitHub machine, 2.01. */
const BY_HAND: Readonly<Record<string, string>> = {
  "test_body_ends.py": "104 s",
  "test_body_file.py": "67 s",
  "test_body_wear.py": "71 s",
  "test_body_poses.py": "three minutes, and red on main since the game has other clips (2.01)",
  "test_body_end_poses.py": "two minutes, and red on main since the game has other clips (2.01)",
  "test_chains.py": "a few minutes",
  "test_garments.py": "10 to 25 minutes",
  "test_wzor.py": "wants Blender",
};

/**
 * Classes of a file that is started in part. `File`: the build's bytes hang on the processor. With AVX-512 they are the game's; without it (one of four
 * machines of GitHub on 2.01, EPYC 7763) the hair has three thin triangles more and five normals differ by 3e-17.
 */
const LEFT_OUT: Readonly<Record<string, string>> = { "test_base_layer.py": "File", "test_head.py": "Built", "test_whole.py": "Files, Poses" };

const yml = read(".github/workflows/ci.yml");
const from = yml.indexOf("\n  models:\n");
const job = yml.slice(from, yml.indexOf("\n  e2e:\n", from)).replace(/^\s*#.*$/gm, "");
const wrappers = readdirSync(join(ROOT, "tools/blender/test")).filter((f) => f.endsWith(".test.ts") && f !== "python-in-ci.test.ts")
  .map((f) => read(`tools/blender/test/${f}`).replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, "")).join("\n");
const files = readdirSync(join(ROOT, "tools/blender"), { recursive: true, encoding: "utf8" }).filter((f) => /(^|\/)test_\w+\.py$/.test(f)).map((f) => f.split("/").at(-1)!);

afterEach(() => { vi.unstubAllEnvs(); vi.restoreAllMocks(); });

describe("the figures' Python tests in CI (G-2397)", () => {
  it("every one is started there or has its reason, and none has both", () => {
    const started = (f: string): boolean => wrappers.includes(f) || job.includes(f);
    const helper = ["test_sewing.py"]; // run by test_wardrobe.py
    expect(files.length).toBeGreaterThan(25);
    expect(files.filter((f) => !started(f) && !(f in BY_HAND) && !helper.includes(f))).toEqual([]);
    expect(Object.keys(BY_HAND).filter((f) => started(f) || !files.includes(f))).toEqual([]);
    expect(Object.keys(LEFT_OUT).filter((f) => !started(f))).toEqual([]);
  });

  it("no test here asks for the libraries on its own, past the switch that makes a missing one red", () => {
    const own = [...wrappers.matchAll(/spawnSync\("python3", \["-I", "-c", "import [^"]*"/g)];
    expect(own).toEqual([]);
  });

  it("the job has the switch, the pinned libraries, Mori's head and the tests", () => {
    expect(job).toContain('SEKI_MODELS_REQUIRED: "1"');
    expect(job).toContain("if: needs.changes.outputs.models == 'true'");
    expect(job).toContain("pip install -q --require-hashes --only-binary :all: -r tools/blender/python-requirements.txt");
    expect(job).toContain("SEKI_GLOWA: ${{ runner.temp }}/glowa.vrm");
    expect(job).toContain("vitest run tools/blender/test");
    expect(job).toContain("test_whole.py Steps");
    expect(job).toContain("test_tkanki.py Built");
    for (const row of read("tools/blender/python-requirements.txt").split("\n").filter((l) => l && !l.startsWith("#"))) expect(row).toMatch(/^\w+==[\d.]+ --hash=sha256:[0-9a-f]{64}$/);
  });

  it("the mutations of a generator get the same libraries on GitHub's machines", () => {
    const mutate = read(".github/workflows/mutate.yml");
    expect(mutate).toContain("if grep -q 'tools/blender/' \"$RUNNER_TEMP/lista.json\"; then echo \"python=true\"");
    expect(mutate).toContain("--require-hashes --only-binary :all: -r narzedzie/tools/blender/python-requirements.txt");
    expect(mutate).toContain('echo "SEKI_MODELS_REQUIRED=1" >> "$GITHUB_ENV"');
  });

  it("a missing library leaves the test out with a sentence, and with the switch the test runs and is red", () => {
    const said = vi.spyOn(console, "info").mockImplementation(() => undefined);
    vi.stubEnv("SEKI_MODELS_REQUIRED", "");
    expect(hasPython("json")).toBe(true);
    expect(said).not.toHaveBeenCalled();
    expect(hasPython("json, nie_ma_takiej")).toBe(false);
    expect(said).toHaveBeenCalledTimes(1);
    vi.stubEnv("SEKI_MODELS_REQUIRED", "1");
    expect(hasPython("json, nie_ma_takiej")).toBe(true);
    expect(said).toHaveBeenCalledTimes(1);
  });
});
