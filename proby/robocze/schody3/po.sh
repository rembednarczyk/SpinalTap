#!/bin/bash
cd /home/user/SpinalTap/.claude/worktrees/schody3; export VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2
node tools/map-przelicz/src/przelicz.ts --od 3 --out /tmp/claude-0/s/999399459739/scratchpad/schody3-przelicz3 > /tmp/claude-0/s/999399459739/scratchpad/schody3-przelicz3.log 2>&1
echo "przelicz $?" > /tmp/claude-0/s/999399459739/scratchpad/schody3/po.stan
mv /tmp/claude-0/s/999399459739/scratchpad/schody3/chod2 /tmp/claude-0/s/999399459739/scratchpad/schody3/chod2-stare; timeout 1500 pnpm -s sonda /tmp/claude-0/s/999399459739/scratchpad/schody3/chod2.ts --out /tmp/claude-0/s/999399459739/scratchpad/schody3/chod2 > /tmp/claude-0/s/999399459739/scratchpad/schody3/chod2.log 2>&1; echo "chod2 $?" >> /tmp/claude-0/s/999399459739/scratchpad/schody3/po.stan
pnpm gates --only typecheck,lint --out /tmp/claude-0/s/999399459739/scratchpad/schody3-gates4 > /tmp/claude-0/s/999399459739/scratchpad/schody3-gates4.log 2>&1; echo "bramki $?" >> /tmp/claude-0/s/999399459739/scratchpad/schody3/po.stan
echo koniec >> /tmp/claude-0/s/999399459739/scratchpad/schody3/po.stan
