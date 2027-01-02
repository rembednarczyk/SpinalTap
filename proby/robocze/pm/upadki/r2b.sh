#!/bin/bash
cd /home/user/SpinalTap/.claude/worktrees/upadki; K=/tmp/claude-0/s/999399459739/scratchpad/pm/upadki
VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 400 pnpm exec vitest run packages/engine/test/death-from-here.test.ts > $K/t4.log 2>&1; $K/tsc.sh; echo T4
git add -A packages/engine/src; git commit -qF $K/r2b.msg; echo COMMIT
bash $K/film.sh nowe 0 1 2 3 7 9
/home/user/bin/seki-heavy timeout 300 node tools/animations/src/porownaj/film/film.ts /root/mixamo $K/klatki --upadki --out $K/film2.mp4 --ark $K/ark2.png && echo FILM
(cd packages/app && rm -rf $K/dist-po && /home/user/bin/seki-heavy timeout 900 pnpm exec vite build --outDir $K/dist-po --emptyOutDir > $K/build.log 2>&1 && git rev-parse HEAD > $K/dist-po/SHA.txt && echo DIST)
$K/d.sh k2.txt tylglowa,prawo,lewo,kucki,kuckiprzod,kuckiprawo kaito,hana 200 2
pnpm exec eslint $(git diff --name-only aeae2fa2e HEAD -- '*.ts' | grep -v generated) 2>&1 | tail -5
echo WSZYSTKO
