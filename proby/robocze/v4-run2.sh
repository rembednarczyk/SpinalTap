#!/bin/bash
V=/tmp/claude-0/s/999399459739/scratchpad
while kill -0 $1 2>/dev/null; do sleep 5; done
for v in po r2 main; do cd $V/v4-$v; V4_OUT=$V/v4-bron-$v.jsonl VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 1500 npx vitest run packages/engine/test/v4-bron.test.ts > $V/v4-l-bron-$v.log 2>&1; echo "bron $v $?" >> $V/v4-run.log; done
for dt in 0.016667 0.066667; do for v in po main; do cd $V/v4-$v; V4_DT=$dt V4_OUT=$V/v4-dt-$v-$dt.jsonl V4_PLAN=a VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 1500 npx vitest run packages/engine/test/v4-sonda.test.ts > $V/v4-l-dt-$v-$dt.log 2>&1; echo "dt $v $dt $?" >> $V/v4-run.log; done; done
echo KONIEC2 >> $V/v4-run.log
