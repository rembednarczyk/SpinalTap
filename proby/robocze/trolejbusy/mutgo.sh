#!/bin/bash
T=/tmp/claude-0/s/999399459739/scratchpad/trolejbusy; cd /home/user/SpinalTap/.claude/worktrees/trolejbusy
for k in 1 2 3 4; do VITEST_MAX_WORKERS=2 pnpm -s mutate $T/mut.json --auto-progi --auto-linie --base origin/main --czesc $k/4 --out $T/mut-$k --testy packages/sim/test/trolley-ends.test.ts packages/sim/test/traffic-turns-made.test.ts packages/sim/test/traffic-turns-on.test.ts packages/sim/test/van-people.test.ts packages/sim/test/van-wedge.test.ts > $T/mut-$k.log 2>&1; echo $? > $T/mut-$k.kod; done
