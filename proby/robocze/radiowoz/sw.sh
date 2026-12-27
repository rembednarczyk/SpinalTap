#!/bin/bash
# sw.sh <name> <lo,hi,step> <kinds>
S=/tmp/claude-0/s/999399459739/scratchpad; cd /home/user/SpinalTap/.claude/worktrees/radiowoz; rm -f $S/radiowoz/$1.txt
OUT=$S/radiowoz/$1.txt SW=$2 KINDS=$3 timeout 900 /home/user/bin/seki-heavy pnpm exec vitest run packages/sim/test/zz-radiowoz-sweep.test.ts > $S/radiowoz/$1.log 2>&1
cat $S/radiowoz/$1.txt
