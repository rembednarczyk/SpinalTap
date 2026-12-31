P=/tmp/claude-0/s/999399459739/scratchpad/pm/cieniowanie; cd $P; rm -rf dist-film fl; cp -r dist-po dist-film; mkdir -p fl
for s in "strzal nowe 7" "tlum nowe 24" "cien nowe 21" "noc nowe 24" "obrot nowe 24" "rozmowa nowe 24"; do
ZDJECIA_LIB=file:///home/user/SpinalTap/.claude/worktrees/cien2/tools/zdjecia/src/game.ts DIST_PO=$P/dist-film OUT=$P/fl /home/user/bin/seki-heavy timeout 800 node film-ci.mjs $s; echo "$s -> $?"; done; echo KONIEC
