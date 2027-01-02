#!/bin/bash
cd /home/user/SpinalTap/.claude/worktrees/upadki; K=/tmp/claude-0/s/999399459739/scratchpad/pm/upadki
bash $K/film.sh nowe 0 1
(cd packages/app && rm -rf $K/dist-po && /home/user/bin/seki-heavy timeout 900 pnpm exec vite build --outDir $K/dist-po --emptyOutDir > $K/build.log 2>&1 && git rev-parse HEAD > $K/dist-po/SHA.txt && echo DIST)
/home/user/bin/seki-heavy timeout 300 node tools/animations/src/porownaj/film/film.ts /root/mixamo $K/klatki --upadki --out $K/film1.mp4 --ark $K/ark1.png && echo FILM
VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 900 pnpm exec vitest run $(ls packages/engine/test/*.ts | grep -E "/(death-|lying-skin|corpse-hold|knockdown|dropped-weapons|dead-hands|skirt-legs|cast-moves)") tools/map-przelicz/test/tables.test.ts > $K/testy.log 2>&1; echo KONIEC >> $K/testy.log
cp $K/_sonda-upadki.test.ts packages/engine/test/; $K/sonda.sh k1 | grep Tests; rm -f packages/engine/test/_sonda*
$K/tsc.sh; /home/user/bin/seki-heavy timeout 300 pnpm exec tsc --noEmit -p tools/animations 2>&1 | head -5
pnpm exec eslint $(git diff --name-only aeae2fa2e HEAD -- '*.ts' | grep -v generated) 2>&1 | tail -5
echo WSZYSTKO
