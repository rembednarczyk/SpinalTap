#!/bin/bash
# jedno wejście do kolejki: po dwa procesy naraz
V=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=1
s(){ (cd $V/v4-$1; V4_OUT=$V/v4-o-$1-$2.jsonl V4_PLAN=$2 V4_CAST=$3 V4_SEEDS=${4:-1} timeout 850 npx vitest run packages/engine/test/v4-sonda.test.ts > $V/v4-l-$1-$2-${3%%,*}.log 2>&1; echo "$1 $2 $3 rc=$?" >> $V/v4-run.log); }
b(){ (cd $V/v4-$1; V4_OUT=$V/v4-bron-$1.jsonl timeout 850 npx vitest run packages/engine/test/v4-bron.test.ts > $V/v4-l-bron-$1.log 2>&1; echo "bron $1 $?" >> $V/v4-run.log); }
d(){ (cd $V/v4-$1; V4_DT=$2 V4_OUT=$V/v4-dt-$1-$2.jsonl V4_PLAN=a V4_CAST=${3:-seki,mei,hana,tetsu,kurosawa} timeout 850 npx vitest run packages/engine/test/v4-sonda.test.ts > $V/v4-l-dt-$1-$2.log 2>&1; echo "dt $1 $2 $?" >> $V/v4-run.log); }
A=seki,mei,hina,hana; B=ume,tetsu,kaito,kurosawa
case $1 in
1) s r2 k $B; s po c $A & s po c $B & wait; s main a $A & s main a $B & wait;;
2) s po b $A & s po b $B & wait; b po & b r2 & wait;;
3) for v in po r2 main; do (cd $V/v4-$v; V4_OUT=$V/v4-hana-$v.jsonl timeout 850 npx vitest run packages/engine/test/v4-hana.test.ts > $V/v4-l-hana-$v.log 2>&1) & done; wait; s main b $A & s main b $B & wait; s r2 c tetsu,kaito,kurosawa & s po a ganger,riko,nao,kiku,sachiko,goro,koji 2 & wait;;
l) for v in po r2 main; do (cd $V/v4-$v; V4_OUT=$V/v4-lok-$v.jsonl timeout 850 npx vitest run packages/engine/test/v4-lokiec.test.ts > $V/v4-l-lok-$v.log 2>&1) & done; wait;;
4) d po 0.016667 & d po 0.066667 & wait; d main 0.066667 & d main 0.016667 & wait;;
h) for v in po r2 main; do (cd $V/v4-$v; V4_OUT=$V/v4-hana-$v.jsonl timeout 850 npx vitest run packages/engine/test/v4-hana.test.ts > $V/v4-l-hana-$v.log 2>&1) & done; wait;;
esac
[ "$1" = 3 ] && bash $V/v4-blok.sh l
echo BLOK$1 >> $V/v4-run.log
