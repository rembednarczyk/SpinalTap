S=/tmp/claude-0/s/999399459739/scratchpad
cd $S/v-tulow3
for w in "sachiko chod-tyl" "ume chod-tyl" "hebi chod-przod" "kurosawa bieg-przod" "hana bieg-bok" "seki chod-bok"; do set -- $w; IDS=0 /home/user/bin/seki-heavy timeout 600 node film.ts $S/v-tulow-wt po $1 $2 k 2>&1 | grep -v "^BJS" | cut -c1-400; done; echo KONIEC
