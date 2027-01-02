#!/bin/bash
cd /tmp/claude-0/s/999399459739/scratchpad/v5a-wt
for u in 0,1,2,3 4,5,6,7 8,9,10,11; do /home/user/bin/seki-heavy timeout 800 node tools/animations/src/porownaj/film/film.ts /root/mixamo /tmp/claude-0/s/999399459739/scratchpad/v5a-klatki --kucanie --kolumna nowe --ujecia $u; done
echo KONIEC
