#!/bin/bash
# run.sh <po|baza> <out> ; V3_FPS V3_MO
S=/tmp/claude-0/s/999399459739/scratchpad; T=$S/v3-ciala-$1/packages/engine/test
for p in 0 1; do sed "s/@PART@/$p/" $S/v3-ciala/v3-a.body.ts > $T/v3-a$p.test.ts; done
cd $S/v3-ciala-$1; export V3_OUT=$2 VITEST_MAX_WORKERS=2; rm -f $2
/home/user/bin/seki-heavy timeout 900 pnpm exec vitest run packages/engine/test/v3-a0.test.ts packages/engine/test/v3-a1.test.ts > $2.log 2>&1; echo "KOD $?" >> $2.log
