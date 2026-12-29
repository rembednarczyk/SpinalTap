#!/bin/bash
# bud.sh: buduje worktree patronki do dist-po i zapisuje sha
cd /home/user/SpinalTap/.claude/worktrees/patronka && /home/user/bin/seki-heavy timeout 900 pnpm --filter @seki/app exec vite build --outDir /tmp/claude-0/s/999399459739/scratchpad/pm/patronka/dist-po --emptyOutDir 2>&1 | tail -2; git rev-parse HEAD > /tmp/claude-0/s/999399459739/scratchpad/pm/patronka/dist-po.sha
