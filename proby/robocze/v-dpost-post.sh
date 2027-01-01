#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2
for v in po przed; do cd $S/v-dpost-$v; cp $S/dostawy-postoje/zz/zz-postoje.ts packages/sim/test/; cp $S/v-dpost-post.test.ts packages/sim/test/zz-v-post.test.ts; rm -f $S/v-dpost-post-$v.jsonl
P_OUT=$S/v-dpost-post-$v.jsonl /home/user/bin/seki-heavy timeout 400 pnpm exec vitest run packages/sim/test/zz-v-post.test.ts > $S/v-dpost-post-$v.log 2>&1; done
