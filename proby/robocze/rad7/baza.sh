#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/rad7-head; export VITEST_MAX_WORKERS=2; rm -f $S/rad7/slow-head.txt
for T in low high; do V_STEPS=6000 V_CROWD=low V_TRAFFIC=$T V_SEEDS=4409,4517,6101,6203 V_CASES='[[82,20,-15,8]]' V_OUT=$S/rad7/slow-head.txt timeout 880 pnpm exec vitest run packages/sim/test/rad7-dyn.test.ts; done > $S/rad7/slow-head.log 2>&1
echo koniec >> $S/rad7/slow-head.log
