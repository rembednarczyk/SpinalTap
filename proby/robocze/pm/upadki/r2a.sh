#!/bin/bash
cd /home/user/SpinalTap/.claude/worktrees/upadki; K=/tmp/claude-0/s/999399459739/scratchpad/pm/upadki
bash $K/lift.sh > $K/lift-c.txt; echo LIFT
VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 900 pnpm exec vitest run $(ls packages/engine/test/*.ts | grep -E "/(death-|lying-skin|lying-lift|lying-jump|corpse-hold|knockdown|dropped-weapons|character-deaths|skirt-legs|cast-moves)") > $K/testy2.log 2>&1; echo TESTY
