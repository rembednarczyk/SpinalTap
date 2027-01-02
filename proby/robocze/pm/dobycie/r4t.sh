#!/bin/bash
D=/tmp/claude-0/s/999399459739/scratchpad/pm/dobycie; W=/home/user/SpinalTap/.claude/worktrees/dobycie; H=/home/user/bin/seki-heavy; cd $D; while [ ! -e r4h.ok ]; do sleep 2; done
$H timeout 800 python3 zloz4.py
cd $W; export VITEST_MAX_WORKERS=2; s=$(git rev-parse HEAD)
$H timeout 800 pnpm --filter ./packages/app exec vite build --outDir $D/dist-po --emptyOutDir > $D/dist4.log 2>&1 && echo $s > $D/dist-po.sha; echo dist=$?
$H timeout 300 pnpm -s depcheck; echo depcheck=$?
$H timeout 800 pnpm exec vitest run tools/code-health/test/god-measures.test.ts tools/code-health/test/god-objects.test.ts packages/engine/test/{dropped-weapons,dropped-weapons-place,death-drop,fallen-weapons,character-deaths,camera-fov,camera-grab,camera-roll,camera-shoulder,fpp-fists,fpp-hands,fpp-kick,fpp-sight-clear,fpp-weapon-model,weapon-instant,weapon-mount,melee-poses,melee-weapons,carry-wiring,carry-gear,loadout,empty-hand,cast-moves}.test.ts 2>&1 | tail -40; echo testy=$?
