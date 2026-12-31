#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-rad2-po
P="packages/sim/test/police-"; F="packages/sim/src"
pnpm dowod ${P}corner.test.ts ${P}keep-line.test.ts ${P}map-on-call.test.ts ${P}round-map.test.ts ${P}solids.test.ts ${P}turn-by-her.test.ts ${P}wait-by.test.ts ${P}parked-cars.test.ts --files $F/systems/police-stages.ts $F/world/police-{beside,driver,round,solids,turn}.ts --base 3ac20e700 --out $S/v-dom/dowod > $S/v-dom/dowod.log 2>&1; echo "rc $?" >> $S/v-dom/dowod.log
pnpm mutate $S/v-dom/mut.json --out $S/v-dom/mut > $S/v-dom/mut.log 2>&1; echo "rc $?" >> $S/v-dom/mut.log
