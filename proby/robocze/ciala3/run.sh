#!/bin/bash
# run.sh <worktree> <out.jsonl> ; env C3_*
S=/tmp/claude-0/s/999399459739/scratchpad/ciala3; T=$1/packages/engine/test
for p in 0 1; do sed "s/@PART@/$p/" $S/zz-c3.body.ts > $T/zz-c3-$p.test.ts; done
cd $1; export C3_OUT=$2 VITEST_MAX_WORKERS=2; rm -f $2
/home/user/bin/seki-heavy timeout ${LIM:-900} pnpm exec vitest run packages/engine/test/zz-c3-0.test.ts packages/engine/test/zz-c3-1.test.ts > $2.log 2>&1; c=$?
rm -f $T/zz-c3-0.test.ts $T/zz-c3-1.test.ts; echo "KOD $c" >> $2.log
