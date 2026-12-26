#!/bin/bash
V=/tmp/claude-0/s/999399459739/scratchpad
until grep -q "KONIEC2" $V/v4-run.log; do sleep 5; done
for g in 0,1,2 3,4,5 6,7,8 9,10,11 12,13; do VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 1500 python3 $V/v4-mut.py $g; done
echo KONIEC3 >> $V/v4-run.log
