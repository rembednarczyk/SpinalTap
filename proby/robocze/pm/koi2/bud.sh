#!/bin/bash
# bud.sh <katalog dist>
cd /home/user/SpinalTap/.claude/worktrees/karp && /home/user/bin/seki-heavy timeout 900 pnpm --filter @seki/app exec vite build --outDir $1 --emptyOutDir 2>&1 | tail -2
