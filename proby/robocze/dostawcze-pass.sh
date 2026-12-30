cd /home/user/SpinalTap/.claude/worktrees/dostawcze
cat > packages/sim/test/zz-t.test.ts <<'F'
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { expect, it } from "vitest";
import { trafficLanes } from "../src/content/traffic";
it("t", () => { const t = performance.now(); const l = trafficLanes().filter((r) => r.use === "deliveries"); const ms = performance.now() - t; const B = process.env.DOST_OUT! + ".baza"; const now = Object.fromEntries(l.map((r) => [r.id, JSON.stringify(r.points)])); if (!existsSync(B)) writeFileSync(B, JSON.stringify(now)); const was = JSON.parse(readFileSync(B, "utf8")); writeFileSync(process.env.DOST_OUT!, `${ms.toFixed(0)} ms, tras ${l.length}, inne: ${l.filter((r) => was[r.id] !== now[r.id]).map((r) => r.id.split("#")[0])}`); expect(1).toBe(1); }, 90000);
F
rm -f /tmp/claude-0/s/999399459739/scratchpad/dostawcze-t4.txt.baza
for p in 1500 600 300 150; do sed -i "s/, PASSES, NEAR\] = \[300, 30000, 100000, [0-9]*,/, PASSES, NEAR] = [300, 30000, 100000, $p,/" packages/sim/src/content/van-line.ts; DOST_OUT=/tmp/claude-0/s/999399459739/scratchpad/dostawcze-t4.txt VITEST_MAX_WORKERS=1 pnpm exec vitest run packages/sim/test/zz-t.test.ts >/dev/null 2>&1; echo "$p $(cat /tmp/claude-0/s/999399459739/scratchpad/dostawcze-t4.txt)"; done
rm packages/sim/test/zz-t.test.ts
