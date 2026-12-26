#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad/rece5; export VITEST_MAX_WORKERS=2
v() { cd $S/$1; R5_OUT=$S/$3.txt /home/user/bin/seki-heavy timeout 1500 pnpm exec vitest run packages/engine/test/$2 > $S/$3.log 2>&1; echo "$3 rc=$?" >> $S/seria.log; }
v przed arm-limp.test.ts dowod
v nowa zz-reg.test.ts reg-nowa
v przed zz-reg.test.ts reg-przed
export R5_N=180 R5_V='[[2.45,1],[2.65,0.8],[2.97,0.5],[3.5,1]]'
for w in seki,mei,hina,hana ume,tetsu,kaito,kurosawa; do export R5_WHO=$w; for d in nowa main przed; do v $d zz-r5.test.ts dl-$d; done; done
echo KONIEC >> $S/seria.log
