P=/tmp/claude-0/s/999399459739/scratchpad/pm/cieniowanie; cd /home/user/SpinalTap/.claude/worktrees/cien2
VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 300 pnpm exec vitest run packages/engine/test/toon-shader-parts.test.ts > $P/testy4.log 2>&1; echo KONIEC $? >> $P/testy4.log
$P/buduj.sh $P/dist-po; cd $P; rm -rf dist-film; cp -r dist-po dist-film
for s in "tlum nowe 24" "strzal nowe 7" "cien nowe 21" "noc nowe 24" "obrot nowe 24" "rozmowa nowe 24"; do
ZDJECIA_LIB=file:///home/user/SpinalTap/.claude/worktrees/cien2/tools/zdjecia/src/game.ts DIST_PO=$P/dist-film OUT=$P/fl /home/user/bin/seki-heavy timeout 800 node film-ci.mjs $s; echo "$s -> $?"; done; echo KONIEC
