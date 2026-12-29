#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; P=$S/alchemia; cd /home/user/SpinalTap/.claude/worktrees/alchemia
export VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2
while ! grep -q KONIEC $P/calosc.log; do sleep 3; done
/home/user/bin/seki-heavy timeout 800 pnpm dowod packages/engine/test/alchemia-build.test.ts --files packages/engine/src/renderer/alchemia/alchemia-view.ts packages/engine/src/renderer/alchemia/gallery-detail-view.ts packages/engine/src/renderer/babylon-renderer.ts --base origin/main > $P/dowod.log 2>&1; echo "dowod $?"
/home/user/bin/seki-heavy timeout 3000 pnpm gates --out $S/alchemia-gates > $P/gates.log 2>&1; echo "gates $?"
echo GOTOWE
