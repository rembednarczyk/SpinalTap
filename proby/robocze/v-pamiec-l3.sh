S=/tmp/claude-0/s/999399459739/scratchpad
while ! grep -q "szum" $S/v-pamiec-lancuch.log; do sleep 3; done
VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 600 bash $S/v-pamiec-run3.sh > $S/v-pamiec-run3.log 2>&1; echo "run3 $?" >> $S/v-pamiec-lancuch.log
