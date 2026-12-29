#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v2-poscig-wt; export VITEST_MAX_WORKERS=2; T=packages/sim/test
F="--files packages/sim/src/systems/police-stages.ts packages/sim/src/world/police-turn.ts --base origin/main"
/home/user/bin/seki-heavy timeout 280 pnpm dowod $T/tessen-hunt-parked.test.ts $T/police-parked-cars.test.ts $F --out $S/v2-poscig-d25 > $S/v2-poscig-d25.log 2>&1
/home/user/bin/seki-heavy timeout 280 pnpm dowod $T/police-turn-by-her.test.ts $T/police-turn-short.test.ts $F --out $S/v2-poscig-d35 > $S/v2-poscig-d35.log 2>&1
/home/user/bin/seki-heavy timeout 800 pnpm mutate $S/v2-poscig-mut.json --out $S/v2-poscig-mut > $S/v2-poscig-mut.log 2>&1
echo KONIEC >> $S/v2-poscig-mut.log
