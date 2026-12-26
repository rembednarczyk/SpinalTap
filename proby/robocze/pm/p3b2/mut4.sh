#!/bin/bash
P=/tmp/claude-0/s/999399459739/scratchpad/pm/p3b2; export VITEST_MAX_WORKERS=2
while [ ! -f $P/r4b.done ]; do sleep 5; done
cd /home/user/SpinalTap/.claude/worktrees/glebia
for f in $P/mut4/[0-9]*.json; do i=$(basename $f .json); /home/user/bin/seki-heavy node tools/dowod/src/mutate.ts $f --out $P/mut4/out$i > $P/mut4/$i.log 2>&1; done
/home/user/bin/seki-heavy node tools/dowod/src/mutate.ts --auto-progi --base 3bbdd563 --out $P/mut4/outauto > $P/mut4/auto.log 2>&1
echo KONIEC > $P/mut4.done
