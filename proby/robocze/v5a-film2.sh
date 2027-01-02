#!/bin/bash
for r in wt:nowe; do cd /tmp/claude-0/s/999399459739/scratchpad/v5a-${r%%:*}; /home/user/bin/seki-heavy timeout 800 node tools/animations/src/porownaj/film/film.ts /root/mixamo /tmp/claude-0/s/999399459739/scratchpad/v5a-klatki --kucanie --kolumna ${r##*:} --ujecia 12,13,14,15; done; echo KONIEC
