#!/bin/bash
# v-obs-film.sh <kolumna> <ujecia> [--obrys]
S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-obsada
exec $S/v-obs-moje.sh timeout 900 node tools/animations/src/porownaj/film/film.ts /root/mixamo $S/ruch/obsada-kontrola/klatki --obsada --kolumna $1 --ujecia $2 $3
