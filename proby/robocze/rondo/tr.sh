#!/bin/bash
# tr.sh <ziarno,hx,hz,od,do,idA,idB> <wynik>: ślad decyzji pary w lookAhead (exp); przywraca źródło
R=/tmp/claude-0/s/999399459739/scratchpad/rondo; cd $R/exp; bash $R/sync.sh; python3 -I $R/tr.py $1
sed 's/for (let t = 0; t < to! \* 60; t++) { sim.step();/const TR: any = []; (globalThis as any).TR = TR; for (let t = 0; t < to! * 60; t++) { TR.t = (t \/ 60).toFixed(2); sim.step();/; s/out.join("\\n")/TR.filter((l: string) => Number(l.split(" ")[0]) >= from!).join("\\n")/' $R/slad.test.ts > packages/sim/test/zz-rondo-tr.test.ts
P=$1 WYNIK=$2 VITEST_MAX_WORKERS=1 /home/user/bin/seki-heavy timeout 110 pnpm exec vitest run packages/sim/test/zz-rondo-tr.test.ts > $R/tr.log 2>&1 || tail -20 $R/tr.log; rm packages/sim/test/zz-rondo-tr.test.ts; bash $R/sync.sh
