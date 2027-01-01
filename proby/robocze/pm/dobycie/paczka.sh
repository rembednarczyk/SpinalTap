#!/bin/bash
cd /tmp/claude-0/s/999399459739/scratchpad/pm/dobycie; rm -f paczka.ok
/home/user/bin/seki-heavy timeout 800 ./run.sh zmiana.json slad2 > paczka.log 2>&1
NOB=1 /home/user/bin/seki-heavy timeout 400 ./run.sh slad0.json slad1 >> paczka.log 2>&1
cd /home/user/SpinalTap/.claude/worktrees/dobycie
VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 840 pnpm exec vitest run packages/engine/test/{carry-gear,carry-wiring,dropped-weapons-place,loadout,melee-poses,melee-weapons,two-hand-hold,two-hand-motion,weapon-clips,weapon-instant,weapon-mount,weapon-stance,weapon-retry,fpp-weapon-model,fpp-fists}.test.ts tools/map-przelicz/test/tables.test.ts > /tmp/claude-0/s/999399459739/scratchpad/pm/dobycie/testy1.log 2>&1
touch /tmp/claude-0/s/999399459739/scratchpad/pm/dobycie/paczka.ok
