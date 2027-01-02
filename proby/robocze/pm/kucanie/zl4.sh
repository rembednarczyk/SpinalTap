/home/user/bin/seki-heavy timeout 800 node tools/animations/src/porownaj/film/film.ts /root/mixamo /tmp/claude-0/s/999399459739/scratchpad/pm/kucanie/klatki --kucanie --ujecia 11,12,13,14,15 --out /tmp/claude-0/s/999399459739/scratchpad/pm/kucanie/film-koniec2.mp4
echo ZLOZONE $?
cp /tmp/claude-0/s/999399459739/scratchpad/pm/kucanie/zz-koszt.test.ts packages/engine/test/
V_OUT=/tmp/claude-0/s/999399459739/scratchpad/pm/kucanie/koszt.txt /home/user/bin/seki-heavy timeout 600 pnpm exec vitest run packages/engine/test/zz-koszt.test.ts 2>&1 | grep -E "Error|Tests "
rm packages/engine/test/zz-koszt.test.ts
cp /tmp/claude-0/s/999399459739/scratchpad/pm/kucanie/zz-kucwst.test.ts packages/engine/test/
V_FPS=30 V_OUT=/tmp/claude-0/s/999399459739/scratchpad/pm/kucanie/kw-k30.json /home/user/bin/seki-heavy timeout 700 pnpm exec vitest run packages/engine/test/zz-kucwst.test.ts 2>&1 | grep -E "Error|Tests "
V_FPS=30 V_OUT=/tmp/claude-0/s/999399459739/scratchpad/pm/kucanie/kw-m30.json /tmp/claude-0/s/999399459739/scratchpad/pm/kucanie/baza-src.sh /home/user/bin/seki-heavy timeout 700 pnpm exec vitest run packages/engine/test/zz-kucwst.test.ts 2>&1 | grep -E "Error|Tests "
rm packages/engine/test/zz-kucwst.test.ts
echo WSZYSTKO
