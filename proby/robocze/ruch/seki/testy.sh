#!/bin/bash
cd /home/user/SpinalTap/.claude/worktrees/ruch; D=/tmp/claude-0/s/999399459739/scratchpad/ruch/seki
for n in 1 2; do
[ $n = 1 ] && F="finger-pose finger-model roll-clips roll-end upper-clips takedown-clips knockdown wake-clip rise-skin boots-ground stance-changes idle-stance fist-clips whole-figure body-clips leg-clips" || F="characters character-dispose cover-clips cover-boots crouch-clips car-seat-model car-leave-pose arm-room arm-lean rolled-hands lying-hands lying-skin dead-hands idle-hands-model hands-over-ground"
L=""; for f in $F; do [ -f packages/engine/test/$f.test.ts ] && L="$L packages/engine/test/$f.test.ts"; done
[ $n = 2 ] && L="$L packages/app/test/boot-params.test.ts"
VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 900 pnpm exec vitest run $L > $D/testy$n.log 2>&1; echo "KONIEC $n $?" >> $D/testy$n.log
done
