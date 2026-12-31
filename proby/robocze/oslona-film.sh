#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; F=$S/pm/oslona-ruch/klatki; T=tools/animations/src/porownaj/film/film.ts
mkdir -p $S/oslona-fz
cd $S/oslona-main && /home/user/bin/seki-heavy timeout 880 node $T $S/oslona-nomix $S/oslona-fz --obsada --kolumna nowe
cd $S/oslona-po && /home/user/bin/seki-heavy timeout 880 node $T $S/oslona-nomix $F --obsada --kolumna nowe
for n in 0 1 2 3 4; do rm -rf $F/0$n-dzis; mv $S/oslona-fz/0$n-nowe $F/0$n-dzis; done
