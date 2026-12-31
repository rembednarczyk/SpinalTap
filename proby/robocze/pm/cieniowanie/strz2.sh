P=/tmp/claude-0/s/999399459739/scratchpad/pm/cieniowanie; cd $P
s="strzal nowe 7"
ZDJECIA_LIB=file:///home/user/SpinalTap/.claude/worktrees/cien2/tools/zdjecia/src/game.ts DIST_PO=$P/dist-film OUT=$P/fl /home/user/bin/seki-heavy timeout 800 node film-ci.mjs $s; echo "$s -> $?"; echo KONIEC
