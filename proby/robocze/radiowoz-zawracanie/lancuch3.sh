#!/bin/bash
A=/tmp/claude-0/s/999399459739/scratchpad/radiowoz-zawracanie; W=/home/user/SpinalTap/.claude/worktrees/radiowoz; cd $W
while ! { [ -f $A/po/gotowe ] && grep -q "put-1" $A/po/gotowe && grep -q "put-0" $A/po/gotowe; }; do sleep 3; done
while ! grep -q KONIEC $A/po/gotowe; do sleep 3; done
GATES_TSC_JOBS=2 /home/user/bin/seki-heavy timeout 880 pnpm gates --only typecheck,lint --out $A/gates > $A/gates.log 2>&1; echo "rc $?" >> $A/gates.log
T=$(ls packages/sim/test/police-*.test.ts packages/sim/test/tessen-*.test.ts)
VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 890 pnpm exec vitest run $T > $A/testy.log 2>&1; echo "rc $?" >> $A/testy.log
echo KONIEC > $A/koniec
