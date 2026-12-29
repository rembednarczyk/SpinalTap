#!/bin/bash
# pomiar.sh <etykieta>: 8 wezwań Słowikowskiego do 100 s, 117 ustawień na Grafie, 76 wezwań miernika
S=/tmp/claude-0/s/999399459739/scratchpad; W=/home/user/SpinalTap/.claude/worktrees/radiowoz5; cd $W; export VITEST_MAX_WORKERS=2
V_STEPS=6000 $S/rad7/slow.sh $1
rm -f $S/rad7/by-$1.txt; V_OUT=$S/rad7/by-$1.txt /home/user/bin/seki-heavy timeout 880 pnpm exec vitest run packages/sim/test/rad7-by.test.ts > $S/rad7/by-$1.log 2>&1
$S/rad6/miernik.sh $W $1
echo koniec > $S/rad7/pomiar-$1.done
