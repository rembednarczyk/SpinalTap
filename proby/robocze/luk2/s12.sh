#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad/luk2; W=/home/user/SpinalTap/.claude/worktrees/luk; H=/home/user/bin/seki-heavy
until [ -f $S/s11.kod ]; do sleep 2; done
export GATES_TSC_JOBS=2; cd $W
VITEST_MAX_WORKERS=2 $H timeout 880 pnpm gates --only typecheck,lint --out $S/gates3 > $S/gates3.log 2>&1; echo $? > $S/gates3.kod
VITEST_MAX_WORKERS=2 $H timeout 880 pnpm exec vitest run $(cd packages/sim/test && grep -lE "systems/(traffic-yield|traffic-narrows|traffic-bodies)\"|traffic-drive\"" *.test.ts | sed 's#^#packages/sim/test/#') packages/sim/test/traffic-golden.test.ts packages/sim/test/traffic-route-memories.test.ts packages/sim/test/determinism.test.ts > $S/testyG.log 2>&1; echo $? > $S/testyG.kod
VITEST_MAX_WORKERS=2 $H timeout 880 pnpm mutate $S/mutG.json --no-lock --out $S/mutG > $S/mutG.log 2>&1; echo $? > $S/mutG.kod
cd $S; A="d112|-93,325|-93,265|auto|114:112:0;d120|-93,325|-93,265|auto|114:120:0;d126|-93,325|-93,265|auto|114:126:0;g672|-93,325|-93,265|auto|106:672:0"
SCENY="$A" ZIARNA=5,6,9,10,22 CZAS=90 ./r.sh zz-v-sceny H-auto
MAIN=1 SCENY="$A" ZIARNA=5,6,9,10,22 CZAS=90 ./r.sh zz-v-sceny H-auto-main
P=-188,152 ZIARNA=1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24 ./r.sh pomiar H-cicha24
P="-340,-70;-438,-76;-105,-61;593,392;188,79;224,167;-361,67;456,-153;736,283" ZIARNA=1,2,3,4 ./r.sh pomiar H-miejsca1
P="912,437;872,740;876,642;733,739;-86,300;388,766;340,701;-394,-245" ZIARNA=1,2,3,4 ./r.sh pomiar H-miejsca2
echo koniec > s12.kod
