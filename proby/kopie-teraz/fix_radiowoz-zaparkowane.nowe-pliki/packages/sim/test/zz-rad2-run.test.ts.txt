import { appendFileSync, readFileSync } from "node:fs";
import { it } from "vitest";
import { env, run } from "./zz-rad2-scene";
it("r2", () => { for (const l of readFileSync(env.IN, "utf8").split("\n").filter(Boolean)) { const t0 = Date.now(); const r = run(JSON.parse(l)); appendFileSync(env.OUT, JSON.stringify({ ...r, ms: Date.now() - t0 }) + "\n"); } }, 3_000_000);
