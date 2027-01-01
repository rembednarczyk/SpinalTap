#!/bin/bash
# run.sh <worktree> <etykieta>
S=/tmp/claude-0/s/999399459739/scratchpad; cd $1; export VITEST_MAX_WORKERS=2
for q in 0 1; do sed "s#PART\"#$q/2\"#" $S/dpost-r2/zz-krag.test.ts > packages/sim/test/zz-krag-$q.test.ts; done
rm -f $S/dpost-r2/$2.jsonl; P_OUT=$S/dpost-r2/$2.jsonl /home/user/bin/seki-heavy timeout 900 pnpm exec vitest run packages/sim/test/zz-krag- > $S/dpost-r2/$2.log 2>&1
rm -f packages/sim/test/zz-krag-?.test.ts
echo "koniec $?" >> $S/dpost-r2/$2.log
