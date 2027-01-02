#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; cd /home/user/SpinalTap/.claude/worktrees/kucanie
for w in seki guard; do V_WHO=$w V_OUT=$S/5a-r3-slad-$1-$w.json $S/5a-r3-test.sh $S/5a-r3-slad-$1-$w.log packages/engine/test/zz-r3-slad.test.ts; done; echo KONIEC > $S/5a-r3-slad-$1.ok
