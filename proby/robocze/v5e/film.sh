#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad
for j in "wt nowe" "base dzis"; do set -- $j; cd $S/v5e-$1; /home/user/bin/seki-heavy timeout 900 node tools/animations/src/porownaj/film/film.ts /root/mixamo $S/v5e/klatki --kucanie --kolumna $2 --ujecia 0; done; echo KONIEC
