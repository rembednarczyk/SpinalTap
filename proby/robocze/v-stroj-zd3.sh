S=/tmp/claude-0/s/999399459739/scratchpad
for w in wt main; do (cd $S/v-stroj-$w && /home/user/bin/seki-heavy timeout 300 node tools/character-preview/src/podglad.ts seki --out ../v-stroj-zdj3-$w --arkusze kolnierz --bez-raportu > ../v-stroj-zdj3-$w.log 2>&1); done; touch $S/v-stroj-zdj3.ok
