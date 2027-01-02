import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { PART } from "./proba.ts";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const OUT = process.env.PROBA_OUT ?? "/tmp";
const say = (s: string): void => { console.log(s); };
const C = "tools/blender/characters/test/", G = "tools/blender/garments/test/";
const LOW = { NPY_DISABLE_CPU_FEATURES: "X86_V3 X86_V4 AVX512_ICL AVX512_SPR AVX512_SKX AVX512F AVX512CD AVX2 FMA3", OPENBLAS_CORETYPE: "Nehalem" };
const SETS: Record<string, string[][]> = {
  szybkie: [[`${C}test_wardrobe.py`], [`${C}test_base_layer.py`], [`${C}test_metrics.py`], [`${C}test_parts.py`], [`${C}test_head.py`, "Parts", "Lips"], [`${G}test_atlas.py`], [`${G}test_whole.py`, "Numbers", "Seen"], [`${C}test_tkanki.py`, "Numbers"], [`${C}test_clothcheck.py`], [`${C}test_collar.py`], [`${G}test_plecak.py`]],
  dawny: [[`${C}old_wardrobe.py`, "Shirt"]],
  ciala: [[`${C}test_body_file.py`], [`${C}test_body_wear.py`], [`${C}test_body_ends.py`], [`${C}test_body_head.py`]],
  ubrania: [[`${G}test_coat.py`], [`${G}test_whole.py`, "Steps"], [`${G}test_built.py`], [`${C}test_tkanki.py`, "Built"]],
  glowa: [[`${C}test_head.py`]],
};

function python(): string {
  const venv = "/tmp/proba-venv/bin/python";
  if (!existsSync(venv)) {
    const at = "/opt/hostedtoolcache/Python";
    const v = existsSync(at) ? readdirSync(at).filter((d) => d.startsWith("3.13")).sort().at(-1) : undefined;
    const t = Date.now();
    execFileSync(v ? `${at}/${v}/x64/bin/python3` : "python3", ["-m", "venv", "/tmp/proba-venv"]);
    execFileSync(venv, ["-m", "pip", "install", "-q", "--require-hashes", "--only-binary", ":all:", "-r", `${ROOT}tools/blender/python-requirements.txt`]);
    say(`instalacja ${v ?? "systemowy"} ${(Date.now() - t) / 1000} s`);
  }
  return venv;
}

it("próba", { timeout: 850_000 }, () => {
  if (PART === "nic") return;
  const py = python();
  say(`PROBA ${PART} ${/model name\s*:\s*(.*)/.exec(readFileSync("/proc/cpuinfo", "utf8"))?.[1]} ${execFileSync(py, ["-c", "import zlib,sys,numpy;print(sys.version.split()[0],zlib.ZLIB_RUNTIME_VERSION)"], { encoding: "utf8" }).trim()}`);
  const kind = PART.split("-")[0]!;
  if (kind === "budowa" || kind === "niska") {
    const t = Date.now();
    const r = spawnSync(py, ["-I", `${ROOT}tools/blender/characters/seki/build.py`, "--out", "/tmp/proba-seki.vrm"], { encoding: "utf8", env: { ...process.env, ...(kind === "niska" ? LOW : {}) } });
    say(`PROBA budowa kod ${r.status} ${(Date.now() - t) / 1000} s ${r.status ? r.stderr.slice(-1500) : ""}`);
    const c = spawnSync(py, ["-I", `${ROOT}${C}porownaj_probe.py`, "/tmp/proba-seki.vrm", `${ROOT}packages/app/public/models/seki.vrm`], { encoding: "utf8" });
    say(c.stdout + c.stderr.slice(-1500));
  } else {
    for (const args of SETS[kind]!) {
      const t = Date.now();
      const r = spawnSync(py, ["-I", ...args], { encoding: "utf8", cwd: ROOT, env: { ...process.env, PATH: `/tmp/proba-venv/bin:${process.env.PATH}` } });
      say(`PROBA ${args.join(" ")} kod ${r.status} ${(Date.now() - t) / 1000} s ${r.status ? r.stderr.split("\n").filter((l) => /^(FAIL|ERROR|Assert|\w*Error)/.test(l)).slice(0, 12).join(" | ") : ""}`);
    }
  }
  expect(1).toBe(1);
});
