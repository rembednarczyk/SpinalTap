#!/bin/bash
# film.sh: klatki wszystkich ujęć, każde ujęcie osobnym wejściem do kolejki; gotowych nie powtarza. Potem film i arkusz.
cd /home/user/SpinalTap/.claude/worktrees/ruch
R=/tmp/claude-0/s/999399459739/scratchpad/ruch; K=$R/klatki
F="node tools/animations/src/porownaj/film/film.ts /root/mixamo $K"
for c in nowe dzis; do for n in ${UJECIA:-0 7 8 9 10 2 4 5 6 1 3}; do
  d=$K/$(printf %02d $n)-$c; [ -f $d/znaki.json ] && continue
  /home/user/bin/seki-heavy timeout 900 $F --kolumna $c --ujecia $n || exit 1
done; done
/home/user/bin/seki-heavy timeout 900 $F --kolumna oryginal ${UJECIA:+--ujecia ${UJECIA// /,}} || exit 1
[ -n "$UJECIA" ] && exit 0
$F --out $R/film1.mp4 && $F --ark $R/ark1.png --ujecia 0,2,4,6,7,8,10 && echo GOTOWE
