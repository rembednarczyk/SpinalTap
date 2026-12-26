#!/bin/bash
V=/tmp/claude-0/s/999399459739/scratchpad
r(){ # ver plan casts seeds
 cd $V/v4-$1; V4_OUT=$V/v4-o-$1-$2.jsonl V4_PLAN=$2 V4_CAST=$3 V4_SEEDS=${4:-1} VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 1500 npx vitest run packages/engine/test/v4-sonda.test.ts > $V/v4-l-$1-$2-${3%%,*}.log 2>&1; echo "$1 $2 $3 rc=$?" >> $V/v4-run.log; }
A=seki,mei,hina,hana; B=ume,tetsu,kaito,kurosawa
r po a $A; r po a $B; r po k $A; r po k $B; r r2 k $A; r r2 k $B; r po c $A; r po c $B
r main a $A; r main a $B; r po b $A; r po b $B; r main b $A; r main b $B; r r2 c tetsu,kaito,kurosawa
r po a ganger,riko,nao,kiku,sachiko,goro,koji 2
r r2 a $A; r r2 a $B
echo KONIEC >> $V/v4-run.log
