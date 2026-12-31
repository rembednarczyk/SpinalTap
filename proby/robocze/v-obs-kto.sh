S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-obsada
KTO=1 $S/v-obs-moje.sh timeout 600 node tools/animations/src/porownaj/film/film.ts /root/mixamo $S/v-obs-kto-tmp --obsada --kolumna nowe --ujecia ${1} 2>&1
