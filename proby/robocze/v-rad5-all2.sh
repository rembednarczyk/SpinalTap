S=/tmp/claude-0/s/999399459739/scratchpad
until grep -q KONIEC $S/v-rad5-all.log; do sleep 3; done
/home/user/bin/seki-heavy bash $S/v-rad5-par.sh d
/home/user/bin/seki-heavy bash $S/v-rad5-dow.sh > $S/v-rad5-dow.log 2>&1
echo KONIEC2
