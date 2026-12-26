#!/bin/bash
R=/tmp/claude-0/s/999399459739/scratchpad/p1d-r3; M=$R/mut
while [ ! -f $M/koniec ]; do sleep 3; done
rm $M/koniec
$R/mutgo.sh p7
rm $M/koniec
cd /home/user/SpinalTap/.claude/worktrees/farba
VITEST_MAX_WORKERS=2 timeout 3400 pnpm -s mutate --auto-progi --base origin/main --out $M/out-auto > $M/auto.log 2>&1; echo "kod $?" >> $M/auto.log
$R/mutgo.sh p8 p9 p10
