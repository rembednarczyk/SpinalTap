import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { it } from "vitest";
import { PART } from "./proba.ts";

it("próba", { timeout: 850_000 }, () => {
  if (PART.startsWith("nic")) return;
  console.log(`PROBA ${PART} ${/model name\s*:\s*(.*)/.exec(readFileSync("/proc/cpuinfo", "utf8"))?.[1]}`);
  const r = spawnSync("bash", ["tools/blender/test/praca.sh", PART.split("-")[0]!], { encoding: "utf8" });
  console.log(r.stdout + r.stderr.slice(-800));
});
