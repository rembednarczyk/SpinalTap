#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad
timeout 600 $S/poscig-czas2.sh
cd /home/user/SpinalTap/.claude/worktrees/poscig; VITEST_MAX_WORKERS=2 timeout 600 pnpm dowod packages/sim/test/police-turn-by-her.test.ts packages/sim/test/tessen-hunt-parked.test.ts packages/sim/test/police-parked-cars.test.ts packages/sim/test/police-turn-short.test.ts --files packages/sim/src/systems/police-stages.ts packages/sim/src/world/police-turn.ts --base origin/main --out $S/poscig-dowod > $S/poscig-dowod.log 2>&1; echo "KONIEC $?" >> $S/poscig-dowod.log
