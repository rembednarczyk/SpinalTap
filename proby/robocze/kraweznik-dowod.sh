S=/tmp/claude-0/s/999399459739/scratchpad; cd /home/user/SpinalTap/.claude/worktrees/kraweznik; export VITEST_MAX_WORKERS=2; T=packages/sim/test; W=packages/sim/src/world
rm -f $S/kraweznik-dow*.log
timeout 900 pnpm dowod $T/police-kerb-solids.test.ts --files $W/police-kerb.ts --base origin/main --out $S/kraweznik-dow1 > $S/kraweznik-dow1.log 2>&1
timeout 900 pnpm dowod $T/police-turn-back.test.ts --files $W/police-driver.ts packages/sim/src/systems/police-stages.ts --base origin/main --out $S/kraweznik-dow2 > $S/kraweznik-dow2.log 2>&1
timeout 900 pnpm dowod $T/police-solids.test.ts --files packages/sim/src/systems/police-stages.ts --base origin/main --out $S/kraweznik-dow3 > $S/kraweznik-dow3.log 2>&1
echo KONIEC > $S/kraweznik-dow.log
