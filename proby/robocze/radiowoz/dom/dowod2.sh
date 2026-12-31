#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; cd /home/user/SpinalTap/.claude/worktrees/radiowoz
T=packages/sim/test; W=packages/sim/src/world
/home/user/bin/seki-heavy timeout 880 pnpm dowod $T/police-map-on-call.test.ts $T/police-round-map.test.ts $T/police-turn-by-her.test.ts $T/police-corner.test.ts $T/police-keep-line.test.ts $T/police-parked-cars.test.ts $T/police-wait-by.test.ts --files $W/police-driver.ts $W/police-beside.ts $W/police-round.ts $W/police-turn.ts packages/sim/src/systems/police-stages.ts --base origin/main --out $S/radiowoz/dom/dowod2 > $S/radiowoz/dom/dowod2.log 2>&1; echo "rc $?" >> $S/radiowoz/dom/dowod2.log
