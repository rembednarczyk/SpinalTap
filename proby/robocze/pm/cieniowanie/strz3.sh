P=/tmp/claude-0/s/999399459739/scratchpad/pm/cieniowanie; cd $P; mkdir -p fl2
ZDJECIA_LIB=file:///home/user/SpinalTap/.claude/worktrees/cien2/tools/zdjecia/src/game.ts DIST_PO=$P/dist-film OUT=$P/fl2 /home/user/bin/seki-heavy timeout 800 node film-ci.mjs strzal nowe 1 13 18; echo "KONIEC $?"
