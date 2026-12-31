S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-obsada2-wt
for k in dzis nowe; do /home/user/bin/seki-heavy timeout 900 node tools/animations/src/porownaj/film/film.ts /root/mixamo $S/ruch/obsada-kontrola/klatki --obsada --kolumna $k --ujecia 21,22,25; done; echo KONIECF
