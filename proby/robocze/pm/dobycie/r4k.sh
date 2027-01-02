#!/bin/bash
D=/tmp/claude-0/s/999399459739/scratchpad/pm/dobycie; W=/home/user/SpinalTap/.claude/worktrees/dobycie; H=/home/user/bin/seki-heavy; cd $W; export VITEST_MAX_WORKERS=2
$H timeout 300 pnpm -s depcheck | tail -2; echo depcheck=${PIPESTATUS[0]}
$H timeout 800 pnpm exec vitest run tools/code-health/test/god-measures.test.ts tools/code-health/test/god-objects.test.ts tools/code-health/test/inherited-fields.test.ts packages/engine/test/{dropped-weapons,dropped-weapons-place,death-drop,fallen-weapons,character-deaths,camera-fov,camera-grab,fpp-hands,fpp-sight-clear,fpp-weapon-model,weapon-instant,weapon-mount,melee-poses,melee-weapons,carry-wiring,carry-gear,loadout,empty-hand,cast-moves,ladder-hands,arm-rest,blow-cut,knockdown-death,struck-again}.test.ts > $D/testy7.log 2>&1; echo testy=$?
cd $D; ./r4b.sh strona-po $W r4z sl4.json seki- kurtka gang && ./r4b.sh strona-po - r4y pr4.json cios smierc drabina unik
