#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2
for v in po przed; do cd $S/v2-dpost-$v; for q in 0 1; do sed "s#PART\"#$q/2\"#" $S/v2-dpost-krag.test.ts > packages/sim/test/zz-krag-$q.test.ts; done
rm -f $S/v2-dpost-krag-$v.jsonl; P_OUT=$S/v2-dpost-krag-$v.jsonl /home/user/bin/seki-heavy timeout 840 pnpm exec vitest run packages/sim/test/zz-krag- > $S/v2-dpost-krag-$v.log 2>&1; rm -f packages/sim/test/zz-krag-*; done; echo koniec > $S/v2-dpost-krag.stan
