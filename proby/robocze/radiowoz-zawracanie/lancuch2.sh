#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; A=$S/radiowoz-zawracanie; M=$(cat $A/przed.pid)
while ! grep -q slow-0 $A/przed/gotowe; do sleep 1; done
kids() { for c in $(pgrep -P $1); do kids $c; echo $c; done; }
K=$(kids $M); kill $M; [ -n "$K" ] && kill $K 2>/dev/null; sleep 5; rm -f $S/rz-przed/packages/sim/test/zz-rz-przed-hunt-*.test.ts
cd $S/rz-po
VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 880 pnpm exec vitest run packages/sim/test/police-unit-golden.test.ts packages/sim/test/traffic-golden.test.ts packages/sim/test/determinism.test.ts > $A/zlote.log 2>&1; echo "rc $?" >> $A/zlote.log
cp $A/zz.ts $S/rz-przed/packages/sim/test/zz-dwa.test.ts; cd $S/rz-przed; V_SET=traf V_ONLY='traf 27 -177 57 290;traf 27 -177 908 290' V_OUT=$A/przed/traf-2.jsonl /home/user/bin/seki-heavy timeout 400 pnpm exec vitest run packages/sim/test/zz-dwa.test.ts > $A/przed/traf-2.log 2>&1; rm -f packages/sim/test/zz-dwa.test.ts
$A/mierz.sh $S/rz-po po stay:2 new:2 calls:2 put:2 turn:2 traf:2 slow:1 kap:1
