#!/bin/bash
# slow.sh <etykieta>: Słowikowskiego, 8 wezwań (4 ziarna × ruch low/high)
S=/tmp/claude-0/s/999399459739/scratchpad; cd /home/user/SpinalTap/.claude/worktrees/radiowoz5; export VITEST_MAX_WORKERS=2; rm -f $S/rad7/slow-$1.txt
/home/user/bin/seki-heavy timeout 880 bash -c "for T in low high; do V_CROWD=low V_TRAFFIC=\$T V_SEEDS=4409,4517,6101,6203 V_CASES='[[82,20,-15,8]]' V_OUT=$S/rad7/slow-$1.txt pnpm exec vitest run packages/sim/test/rad7-dyn.test.ts; done" > $S/rad7/slow-$1.log 2>&1
echo koniec >> $S/rad7/slow-$1.log
