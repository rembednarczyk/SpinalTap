S=/tmp/claude-0/s/999399459739/scratchpad; cd $S; rm -rf v-pamiec-pk; : > v-pamiec-l3.log
for w in "przed przed" "po po" "przed szum"; do set -- $w; /home/user/bin/seki-heavy timeout 600 node $S/v-pamiec-piksel.mjs $S/v-pamiec-dist-$1 $S/v-pamiec-pk/$2 full,elewacje quality=high > $S/v-pamiec-pk-$2.log 2>&1; echo "$2 $?" >> v-pamiec-l3.log; done
VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 600 bash $S/v-pamiec-run3.sh > $S/v-pamiec-run3.log 2>&1; echo "run3 $?" >> v-pamiec-l3.log
