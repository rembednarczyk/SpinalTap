#!/bin/bash
D=/tmp/claude-0/s/999399459739/scratchpad/czasy; cd /home/user/SpinalTap/.claude/worktrees/czasy
# jedno wejście do kolejki, ok. 10 min
/home/user/bin/seki-heavy bash -c "
export VITEST_COVERAGE_SHARD=1
TEST_TIME_OUTPUT=$D/t-po.json VITEST_MAX_WORKERS=1 timeout 500 pnpm exec vitest run --reporter=default --reporter=./tools/test-time/src/reporter.ts packages/engine/test/arm-clip.test.ts packages/engine/test/arm-clip-cloth.test.ts packages/engine/test/arm-load.test.ts > $D/po.log 2>&1; echo exit \$? >> $D/po.log
TEST_TIME_OUTPUT=$D/t-simpor.json VITEST_MAX_WORKERS=1 timeout 400 pnpm exec vitest run --reporter=verbose packages/sim/test/zz-porownanie.test.ts > $D/simpor.log 2>&1; echo exit \$? >> $D/simpor.log"
$D/progi.sh
