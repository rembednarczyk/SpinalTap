#!/bin/bash
# s.sh <nazwa>: sonda kolumn
L=/tmp/claude-0/s/999399459739/scratchpad/luk; cd /home/user/SpinalTap/.claude/worktrees/luk; f=packages/sim/test/zz-luk-$1.test.ts; cp $L/sonda.test.ts $f; rm -f $L/$1.kod
WYNIK=$L/$1.txt VITEST_MAX_WORKERS=1 timeout 840 pnpm exec vitest run $f > $L/$1.log 2>&1; echo $? > $L/$1.kod; rm -f $f
