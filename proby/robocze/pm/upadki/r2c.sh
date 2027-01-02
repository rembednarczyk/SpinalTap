#!/bin/bash
cd /home/user/SpinalTap/.claude/worktrees/upadki; K=/tmp/claude-0/s/999399459739/scratchpad/pm/upadki
$K/d.sh k3.txt kuckiprzod,kucki,kuckilewo kaito,hana 120 2
VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 400 pnpm exec vitest run packages/engine/test/death-from-here.test.ts packages/engine/test/death-hands-model.test.ts packages/engine/test/death-legs-model.test.ts packages/engine/test/death-feet.test.ts packages/engine/test/death-clips.test.ts packages/engine/test/death-walls.test.ts > $K/t7.log 2>&1
$K/tsc.sh; echo WSZYSTKO
