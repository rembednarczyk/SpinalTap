#!/bin/bash
# $1 = po|przed
S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-dpost-$1; export VITEST_MAX_WORKERS=2
cp $S/dostawy-postoje/zz/zz-postoje.ts packages/sim/test/; for q in 0 1; do sed "s#\"./zz-postoje\"#\"./zz-postoje\"#; s#process.env.P_PART ?? \"0/1\"#\"$q/2\"#" $S/v-dpost-stoi.test.ts > packages/sim/test/zz-v-stoi-$q.test.ts; done
rm -f $S/v-dpost-stoi-$1.jsonl; P_OUT=$S/v-dpost-stoi-$1.jsonl exec /home/user/bin/seki-heavy timeout 900 pnpm exec vitest run packages/sim/test/zz-v-stoi- > $S/v-dpost-stoi-$1.log 2>&1
