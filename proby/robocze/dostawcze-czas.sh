export VITEST_MAX_WORKERS=1
T="packages/sim/test/traffic-order.test.ts tools/test-related/test/select.test.ts"
for d in /tmp/claude-0/s/999399459739/scratchpad/dostawcze-przed /home/user/SpinalTap/.claude/worktrees/dostawcze; do cd $d; echo "== $d"; pnpm exec vitest run $T 2>&1 | grep -E "[0-9]{4,}ms|Tests|Error" | cut -c1-160; done
cat /proc/loadavg
cd /home/user/SpinalTap/.claude/worktrees/dostawcze; cat > packages/sim/test/zz-t.test.ts <<'F'
import { writeFileSync } from "node:fs";
import { expect, it } from "vitest";
import { trafficLanes } from "../src/content/traffic";
it("t", () => { const a = performance.now(); trafficLanes(); writeFileSync(process.env.DOST_OUT!, String(performance.now() - a)); expect(1).toBe(1); }, 90000);
F
cp packages/sim/test/zz-t.test.ts /tmp/claude-0/s/999399459739/scratchpad/dostawcze-przed/packages/sim/test/
for d in /tmp/claude-0/s/999399459739/scratchpad/dostawcze-przed /home/user/SpinalTap/.claude/worktrees/dostawcze; do cd $d; DOST_OUT=/tmp/claude-0/s/999399459739/scratchpad/dostawcze-czas.txt pnpm exec vitest run packages/sim/test/zz-t.test.ts >/dev/null 2>&1; echo "lanes $d $(cat /tmp/claude-0/s/999399459739/scratchpad/dostawcze-czas.txt)"; rm packages/sim/test/zz-t.test.ts; done
