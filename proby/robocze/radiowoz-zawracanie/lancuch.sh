#!/bin/bash
A=/tmp/claude-0/s/999399459739/scratchpad/radiowoz-zawracanie; W=/home/user/SpinalTap/.claude/worktrees/radiowoz
while ! grep -q KONIEC $A/przed/gotowe; do sleep 5; done
cd $W/../../../.. ; cd /tmp/claude-0/s/999399459739/scratchpad/rz-po
VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 880 pnpm exec vitest run packages/sim/test/police-unit-golden.test.ts packages/sim/test/traffic-golden.test.ts packages/sim/test/determinism.test.ts > $A/zlote.log 2>&1; echo "rc $?" >> $A/zlote.log
$A/mierz.sh $PWD po stay:2 new:2 calls:2 put:2 turn:2 traf:2 slow:1 kap:1 hunt:2
