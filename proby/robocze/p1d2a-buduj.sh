#!/bin/bash
# p1d2a-buduj.sh <worktree> <dist>
cd "$1" && /home/user/bin/seki-heavy timeout 840 pnpm --filter @seki/app exec vite build --outDir "$2" --emptyOutDir > "$2.log" 2>&1; rc=$?
git -C "$1" rev-parse HEAD > "$2.sha"; echo "rc=$rc" >> "$2.log"
