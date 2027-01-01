#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2
while [ ! -f $S/v2-dpost-krag.stan ]; do sleep 3; done
rm -f $S/v2-dpost-koszt.jsonl
for j in 1 2; do for v in po przed; do cd $S/v2-dpost-$v; cp $S/v2-dpost-koszt.test.ts packages/sim/test/zz-koszt.test.ts; P_V=$v P_OUT=$S/v2-dpost-koszt.jsonl /home/user/bin/seki-heavy timeout 200 pnpm exec vitest run packages/sim/test/zz-koszt.test.ts > $S/v2-dpost-koszt-$v.log 2>&1; rm packages/sim/test/zz-koszt.test.ts; done; done
exec $S/v2-dpost-dalej.sh
