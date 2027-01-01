#!/bin/bash
# v4.sh <wersja>: sondy drugiej kontroli na bieżących źródłach, dwa tory
S=/tmp/claude-0/s/999399459739/scratchpad; V=$1; cd /home/user/SpinalTap/.claude/worktrees/kop-sprint
run() { OUTP=$S/kop/$V-$1$2.txt SH=$2/$3 VITEST_MAX_WORKERS=1 SEKI_COVERAGE=off timeout 400 node_modules/.bin/vitest run packages/engine/test/v-kop4-$1.test.ts >/dev/null 2>&1; }
(run h 0 2; run a 0 6; run a 1 6; run a 2 6) & (run h 1 2; run a 3 6; run a 4 6; run a 5 6) & wait
cat $S/kop/$V-h?.txt > $S/kop/$V-hit.txt; cat $S/kop/$V-a?.txt > $S/kop/$V-all.txt; echo KONIEC $V
