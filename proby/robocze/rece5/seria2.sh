#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad/rece5; export VITEST_MAX_WORKERS=2
rm -f $S/reg2.txt; cd $S/nowa; R5_OUT=$S/reg2.txt /home/user/bin/seki-heavy timeout 1500 pnpm exec vitest run packages/engine/test/zz-reg.test.ts > $S/reg2.log 2>&1; echo "reg2 $?" >> $S/seria2.log
for v in nowa przed main; do ( cd $S/$v; [ -e tools/character-preview/src/film.ts ] && cp $S/film-r5.ts tools/character-preview/src/; /home/user/bin/seki-heavy timeout 900 node tools/character-preview/src/film-r5.ts $S/klatki-$v > $S/film-$v.log 2>&1; echo "film $v $?" >> $S/seria2.log ); done
export Q_N=180
for w in seki,mei,hina,hana ume,tetsu,kaito,kurosawa; do for v in nowa main; do Q_WHO=$w Q_OUT=$S/kon-$v.txt; export Q_WHO Q_OUT; cd $S/$v; /home/user/bin/seki-heavy timeout 1500 pnpm exec vitest run packages/engine/test/zz-q.test.ts > $S/kon-$v.log 2>&1; echo "kon $v $w $?" >> $S/seria2.log; done; done; echo KONIEC >> $S/seria2.log
