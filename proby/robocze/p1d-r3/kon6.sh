#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; R=$S/p1d-r3; cd /home/user/SpinalTap/.claude/worktrees/farba
(VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2 timeout 7000 pnpm gates --only typecheck,lint,depcheck,code-health,test:related --out $R/gates2 > $R/gates2.log 2>&1; echo "kod $?" >> $R/gates2.log)
E2E_PORT=4793 /home/user/bin/seki-heavy timeout 2400 bash -c "git rev-parse HEAD; pnpm build > $R/build.log 2>&1; echo build \$?; uptime; pnpm e2e e2e/npr-perf.spec.ts --output=/dev/shm/p1d-e2e" > $R/e2e.log 2>&1; echo "kod $?" >> $R/e2e.log; uptime >> $R/e2e.log
