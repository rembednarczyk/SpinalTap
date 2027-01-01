#!/bin/bash
# r.sh <test> <nazwa>; zmienne (WAR, MAIN, SCENY...) z otoczenia
L=/tmp/claude-0/s/999399459739/scratchpad/luk2; cd /home/user/SpinalTap/.claude/worktrees/luk; f=packages/sim/test/zz-luk2-$2.test.ts; cp $L/$1.test.ts $f; rm -f $L/$2.kod
WYNIK=$L/$2.txt VITEST_MAX_WORKERS=1 /home/user/bin/seki-heavy timeout 840 pnpm exec vitest run $f > $L/$2.log 2>&1; echo $? > $L/$2.kod; rm -f $f
