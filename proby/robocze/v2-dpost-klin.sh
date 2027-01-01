#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2; cd $S/v2-dpost-po
while [ ! -f $S/v2-dpost-dalej.stan ]; do sleep 3; done
cp $S/dostawy-postoje/zz/zz-postoje.ts packages/sim/test/; for q in 0 1; do sed "s#process.env.P_PART ?? \"0/1\"#\"$q/2\"#" $S/dostawy-postoje/zz/zz-klin2.test.ts > packages/sim/test/zz-v-klin-$q.test.ts; done; rm -f $S/v2-dpost-klin.jsonl
P_S=9 P_SEEDS=23 P_RE="^(Grodzka|Krakowskie)" P_OUT=$S/v2-dpost-klin.jsonl /home/user/bin/seki-heavy timeout 600 pnpm exec vitest run packages/sim/test/zz-v-klin- > $S/v2-dpost-klin.log 2>&1
rm -f packages/sim/test/zz-*; echo koniec > $S/v2-dpost-klin.stan
