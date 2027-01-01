#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad/luk2; cd /home/user/SpinalTap/.claude/worktrees/luk; until [ -f $S/rondo-testy.kod ]; do sleep 2; done
export VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2; rm -f $S/gates2.kod
/home/user/bin/seki-heavy timeout 880 pnpm gates --only typecheck,lint --out $S/gates2 > $S/gates2.log 2>&1; echo $? > $S/gates2.kod
/home/user/bin/seki-heavy timeout 800 pnpm exec vitest run packages/sim/test/traffic-narrows.test.ts packages/sim/test/traffic-narrows-drive.test.ts packages/sim/test/traffic-route-memories.test.ts packages/sim/test/traffic-junction-drive.test.ts packages/sim/test/traffic-junction-meets.test.ts > $S/testy.log 2>&1; echo $? > $S/testy.kod
