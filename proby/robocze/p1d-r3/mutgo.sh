#!/bin/bash
# mutgo.sh <katalog> <paczki...>
M=/tmp/claude-0/s/999399459739/scratchpad/p1d-r3/mut
cd /home/user/SpinalTap/.claude/worktrees/farba
for i in "$@"; do VITEST_MAX_WORKERS=2 timeout 3000 node tools/dowod/src/mutate.ts $M/$i.json --out $M/out-$i > $M/$i.log 2>&1; echo "kod $?" >> $M/$i.log; done
echo koniec > $M/koniec
