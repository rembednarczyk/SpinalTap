#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; O=$1; cd /home/user/SpinalTap/.claude/worktrees/kop-sprint
for p in 1 2 3; do for i in 0 1; do ( OUTP=$S/kop/$O SH=$i/2 VITEST_MAX_WORKERS=1 SEKI_COVERAGE=off timeout 170 node_modules/.bin/vitest run packages/engine/test/v-kop3-a.test.ts > $S/kop/$O.$i.log 2>&1 ) & done; wait; done; echo KONIEC $(wc -l < $S/kop/$O)
