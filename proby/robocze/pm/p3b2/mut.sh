#!/bin/bash
cd /home/user/SpinalTap/.claude/worktrees/glebia
export VITEST_MAX_WORKERS=2
for i in "$@"; do
  if [ "$i" = auto ]; then a="docs/mutacje/adr0143-p3b2-r3.json --auto-progi --base origin/main --lista"; fi
  /home/user/bin/seki-heavy node tools/dowod/src/mutate.ts /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/mut/c$i.json --out /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/mut/out$i > /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/mut/c$i.log 2>&1
done
