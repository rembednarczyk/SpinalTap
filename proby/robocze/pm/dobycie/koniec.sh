#!/bin/bash
P=/tmp/claude-0/s/999399459739/scratchpad/pm/dobycie; W=/home/user/SpinalTap/.claude/worktrees/dobycie; cd $W; H=/home/user/bin/seki-heavy
VITEST_MAX_WORKERS=2 $H timeout 840 pnpm exec vitest run packages/engine/test/{carry-gear,carry-wiring,dropped-weapons-place,loadout,melee-poses,melee-weapons,two-hand-hold,two-hand-motion,weapon-clips,weapon-instant,weapon-mount,weapon-stance,weapon-retry,fpp-weapon-model,fpp-fists}.test.ts tools/map-przelicz/test/tables.test.ts > $P/testy2.log 2>&1
SHA=$(git rev-parse HEAD); $H timeout 850 pnpm --filter ./packages/app exec vite build --outDir $P/dist-po --emptyOutDir > $P/dist.log 2>&1 && echo $SHA > $P/dist-po.sha
touch $P/koniec.ok
