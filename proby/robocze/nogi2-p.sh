#!/bin/bash
# nogi2-p.sh <tag> <only> [base]
S=/tmp/claude-0/s/999399459739/scratchpad; d=/home/user/SpinalTap/.claude/worktrees/nogi; [ "$3" = base ] && d=$S/nogi2-baza
cd $d; rm -f $S/nogi2-$1.txt
VP_OUT=$S/nogi2-$1.txt VP_ONLY=$2 VITEST_MAX_WORKERS=1 timeout 900 pnpm exec vitest run packages/engine/test/nogi2/p.test.ts > $S/nogi2-$1.log 2>&1
tail -5 $S/nogi2-$1.log | grep -E "Tests|Error"; 
