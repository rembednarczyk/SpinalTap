#!/bin/bash
# reszta.sh : podniesienia do konca, commit, film nowe (na twarz), dist, film dzis
cd /home/user/SpinalTap/.claude/worktrees/upadki; K=/tmp/claude-0/s/999399459739/scratchpad/pm/upadki
bash $K/lift.sh > $K/lift-a.txt; echo LIFT1; bash $K/lift.sh > $K/lift-b.txt; echo LIFT2
VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 300 pnpm exec vitest run packages/engine/test/lying-skin.test.ts > $K/skin.log 2>&1
$K/commit.sh "wip(engine): głowa leżącego na twarz niżej, podniesienia policzone od nowa dla nowych upadków (ADR-0145 5b)"
bash $K/film.sh nowe 0 1 7 9
(cd packages/app && rm -rf $K/dist-po && /home/user/bin/seki-heavy timeout 900 pnpm exec vite build --outDir $K/dist-po --emptyOutDir > $K/build.log 2>&1 && git rev-parse HEAD > $K/dist-po/SHA.txt && echo DIST)
$K/dzis.sh bash $K/film.sh dzis 0 1 2 3 4 5 6 7 8 9
echo WSZYSTKO
