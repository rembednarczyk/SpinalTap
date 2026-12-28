cd /tmp/claude-0/s/999399459739/scratchpad/v-tulow
for w in "sachiko chod-tyl,bieg-tyl" "ume chod-tyl,bieg-tyl" "kurosawa bieg-przod" "hana bieg-bok"; do set -- $w; IDS=0 /home/user/bin/seki-heavy timeout 600 node film.ts /tmp/claude-0/s/999399459739/scratchpad/v-tulow/head po $1 $2 k 2>&1 | cut -c1-400; done; echo KONIEC
