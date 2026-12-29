S=/tmp/claude-0/s/999399459739/scratchpad; cd $S
while ! grep -q build $S/v-pamiec-lancuch.log 2>/dev/null; do sleep 3; done
while ! grep -q mut $S/v-pamiec-lancuch.log 2>/dev/null; do sleep 3; done
for w in "przed przed" "po po" "przed szum"; do set -- $w; /home/user/bin/seki-heavy timeout 900 node $S/v-pamiec-piksel.mjs $S/v-pamiec-dist-$1 $S/v-pamiec-pk/$2 full,elewacje quality=high > $S/v-pamiec-pk-$2.log 2>&1; echo "$2 $?" >> $S/v-pamiec-lancuch.log; done
