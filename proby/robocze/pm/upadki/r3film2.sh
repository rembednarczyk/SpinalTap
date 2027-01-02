#!/bin/bash
cd /home/user/SpinalTap/.claude/worktrees/upadki; K=/tmp/claude-0/s/999399459739/scratchpad/pm/upadki
while kill -0 18634 2>/dev/null; do sleep 2; done
bash $K/dzis.sh bash $K/film.sh dzis 0 7 9; git status --short
bash $K/film.sh nowe 0 7 9; echo NOWE
/home/user/bin/seki-heavy timeout 400 node tools/animations/src/porownaj/film/film.ts /root/mixamo $K/klatki --upadki --out $K/film3.mp4 --ark $K/ark3.png && echo FILM
(cd packages/app && rm -rf $K/dist-po && /home/user/bin/seki-heavy timeout 900 pnpm exec vite build --outDir $K/dist-po --emptyOutDir > $K/build.log 2>&1 && git rev-parse HEAD > $K/dist-po/SHA.txt && echo DIST)
echo WSZYSTKO
