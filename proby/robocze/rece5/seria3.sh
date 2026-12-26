#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad/rece5
for v in nowa main; do cd $S/$v; cp $S/film-r5.ts tools/character-preview/src/; /home/user/bin/seki-heavy timeout 900 node tools/character-preview/src/film-r5.ts $S/klatki-$v > $S/film-$v.log 2>&1; echo "film $v $?" >> $S/seria3.log; done
rm -rf $S/a721; git -C $S/main worktree add -q --detach $S/a721 a721d588d; cd $S/a721; pnpm install --offline --frozen-lockfile >/dev/null 2>&1; cp $S/film-r5.ts tools/character-preview/src/; /home/user/bin/seki-heavy timeout 900 node tools/character-preview/src/film-r5.ts $S/klatki-przed > $S/film-przed.log 2>&1; echo "film przed $?" >> $S/seria3.log
cd $S/nowa; Q_N=180 Q_WHO=hana,kurosawa Q_OUT=$S/kon-nowa2.txt VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 900 pnpm exec vitest run packages/engine/test/zz-q.test.ts > $S/kon2.log 2>&1; echo "KONIEC $?" >> $S/seria3.log
