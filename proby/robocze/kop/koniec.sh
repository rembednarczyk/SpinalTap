#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; cd /home/user/SpinalTap/.claude/worktrees/ladowanie; printf '' > $S/kop/wyn.txt
run() { VITEST_MAX_WORKERS=1 SEKI_COVERAGE=off timeout 900 node_modules/.bin/vitest run "${@:2}" > $S/kop/$1.log 2>&1; echo "$1 rc=$?" >> $S/kop/wyn.txt; }
run r1 packages/engine/test/roll-landing.test.ts & 
run r2 $(ls packages/engine/test/*.test.ts | grep -E "/(roll-clips|roll-blow|roll-cut|roll-end|roll-arms|move-clips|fpp-kick|full-|air-clips)") packages/app/test/melee-moves-picture.test.ts tools/code-health/test/god-measures.test.ts tools/code-health/test/god-objects.test.ts tools/code-health/test/scan-loads.test.ts & wait
pnpm -s depcheck > $S/kop/dep.log 2>&1; echo "dep rc=$?" >> $S/kop/wyn.txt; pnpm -s gates --only typecheck,lint > $S/kop/gates.log 2>&1; echo "gates rc=$?" >> $S/kop/wyn.txt; echo KONIEC >> $S/kop/wyn.txt
