#!/bin/bash
R=/tmp/claude-0/s/999399459739/scratchpad/p1d-r3
cd /home/user/SpinalTap/.claude/worktrees/farba
GATES_TSC_JOBS=2 VITEST_MAX_WORKERS=2 timeout 7000 pnpm gates --keep-dist > $R/gates.log 2>&1; echo "kod $?" >> $R/gates.log
uptime > $R/e2e.log
E2E_PORT=4793 /home/user/bin/seki-heavy timeout 1500 pnpm e2e e2e/npr-perf.spec.ts --output=/dev/shm/p1d-e2e >> $R/e2e.log 2>&1; echo "kod $?" >> $R/e2e.log; uptime >> $R/e2e.log
