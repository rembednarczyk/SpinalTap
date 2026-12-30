import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";

/*
 * The patron saint's picture and the list of its lit lines (ADR-0143 P4) come from one run of `tools/blender/patronka/zrob.sh`. `raport.json`, written at its
 * end, has the hashes of the generator's files and of the three it writes; one changed without the others is red here, with no Blender (G-2220).
 */
const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const GENERATOR = "tools/blender/patronka";
const report = JSON.parse(readFileSync(join(ROOT, GENERATOR, "raport.json"), "utf8")) as { zrodla: Record<string, string>; pliki: Record<string, string> };
const files = Object.keys(report.pliki).map((f) => `packages/${f}`);
const scratch = mkdtempSync(join(tmpdir(), "mural-"));
afterAll(() => rmSync(scratch, { recursive: true, force: true }));

const check = (root: string): [number | null, string[]] => {
  const done = spawnSync("python3", ["-I", join(root, GENERATOR, "odcisk.py"), "--sprawdz"], { encoding: "utf8" });
  return [done.status, `${done.stdout}${done.stderr}`.trim().split("\n")];
};

describe("the patron saint's picture and its generator", () => {
  it("are from the same run of zrob.sh", () => {
    expect(check(ROOT)).toEqual([0, ["mural zgodny z odciskiem"]]);
  });

  it("has every file the generator writes in the report, made anew at its end", () => {
    const written = [...readFileSync(join(ROOT, GENERATOR, "wydaj.py"), "utf8").matchAll(/\{R\}\/([\w./-]+)/g)].map((m) => m[1]!);
    expect(written.sort()).toEqual(Object.keys(report.pliki).sort());
    expect(readFileSync(join(ROOT, GENERATOR, "zrob.sh"), "utf8").trimEnd()).toMatch(/python3 wydaj\.py; python3 odcisk\.py$/);
  });

  it("are told apart when one of them changes alone, or the generator gets a file", () => {
    for (const path of [...Object.keys(report.zrodla).map((n) => `${GENERATOR}/${n}`), `${GENERATOR}/raport.json`, `${GENERATOR}/odcisk.py`, ...files]) cpSync(join(ROOT, path), join(scratch, path));
    expect(check(scratch)[0]).toBe(0);
    for (const path of [`${GENERATOR}/zrob.sh`, `${GENERATOR}/linie.py`, `${GENERATOR}/cialo.npz`, ...files]) {
      const kept = readFileSync(join(scratch, path));
      writeFileSync(join(scratch, path), Buffer.concat([kept, Buffer.from("\n")]));
      const [status, lines] = check(scratch);
      expect([status, lines[0]], path).toEqual([1, path.startsWith("packages/") ? `pliki: ${path.slice("packages/".length)}` : `zrodla: ${path.slice(GENERATOR.length + 1)}`]);
      writeFileSync(join(scratch, path), kept);
    }
    writeFileSync(join(scratch, GENERATOR, "nowy.py"), "");
    expect(check(scratch)).toEqual([1, ["zrodla: nowy.py", "mural nie jest z tego generatora: bash tools/blender/patronka/zrob.sh (Blender, kilka minut)"]]);
  });
});
