#!/bin/bash
# mierz.sh <nazwa> <pakiet>
S=/tmp/claude-0/s/999399459739/scratchpad; cd /home/user/SpinalTap/.claude/worktrees/kop-sprint; [ $2 = engine ] || cp -a $S/sprint/engine-main packages/$2; cp $S/sprint/sonda.ts packages/$2/test/v-sprint.test.ts; printf '' > $S/sprint/$1.txt
for i in 0 1; do (OUTP=$S/sprint/$1.txt SH=$i/2 VITEST_MAX_WORKERS=1 SEKI_COVERAGE=off timeout 110 node_modules/.bin/vitest run packages/$2/test/v-sprint.test.ts > $S/sprint/$1.$i.log 2>&1) & done; wait; rm /home/user/SpinalTap/.claude/worktrees/kop-sprint/packages/$2/test/v-sprint.test.ts; [ $2 = engine ] || rm -r /home/user/SpinalTap/.claude/worktrees/kop-sprint/packages/engine-main; wc -l < $S/sprint/$1.txt
