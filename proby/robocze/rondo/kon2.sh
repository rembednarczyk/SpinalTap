#!/bin/bash
R=/tmp/claude-0/s/999399459739/scratchpad/rondo; W=/home/user/SpinalTap/.claude/worktrees/rondo; H=/home/user/bin/seki-heavy; export VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2
until [ -f $R/r2/k2.done ]; do sleep 2; done; rm -f /tmp/claude-0/s/999399459739/scratchpad/rondo/r2/k2.done
cd $W; $H timeout 880 pnpm mutate $R/mut5.json --no-lock --out $R/mut5 > $R/mut5.log 2>&1; echo $? > $R/mut5.kod
cd $R; ./kpl.sh main m0 'dmow moh'; ./kpl.sh exp k2 'moh h1 h2 h3 prz prz0 lub cicha'; ./kpl.sh main m0 'h1 h2 h3 prz prz0 lub cicha'; echo ok > $R/r2/kon2.done
