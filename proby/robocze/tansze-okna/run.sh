#!/bin/bash
# $1 = plik testu, $2 = log
cd /home/user/SpinalTap/.claude/worktrees/okna
export OKNA_OUT=/tmp/claude-0/s/999399459739/scratchpad/tansze-okna VITEST_MAX_WORKERS=2
/home/user/bin/seki-heavy timeout 1500 pnpm exec vitest run $1 > $OKNA_OUT/$2.log 2>&1
echo "kod $?" >> $OKNA_OUT/$2.log
