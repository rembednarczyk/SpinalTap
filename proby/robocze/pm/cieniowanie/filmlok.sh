P=/tmp/claude-0/s/999399459739/scratchpad/pm/cieniowanie; cd $P
for s in tlum noc strzal; do
ZDJECIA_LIB=file:///home/user/SpinalTap/.claude/worktrees/cien2/tools/zdjecia/src/game.ts DIST_PO=$P/dist-film OUT=$P/n1f /home/user/bin/seki-heavy timeout 880 node film-ci.mjs $s nowe 1; echo "$s -> $?"; done; echo KONIEC
