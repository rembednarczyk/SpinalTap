#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-poscig-wt; export VITEST_MAX_WORKERS=2; F="--files packages/sim/src/systems/police-stages.ts packages/sim/src/world/police-turn.ts --base origin/main"; T=packages/sim/test
timeout 200 pnpm dowod $T/tessen-hunt-parked.test.ts $T/police-parked-cars.test.ts $F --out $S/v-poscig-d25 > $S/v-poscig-d25.log 2>&1
timeout 200 pnpm dowod $T/police-turn-by-her.test.ts $T/police-turn-short.test.ts $F --out $S/v-poscig-d35 > $S/v-poscig-d35.log 2>&1
echo KONIEC >> $S/v-poscig-d35.log
