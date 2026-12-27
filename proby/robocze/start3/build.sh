#!/bin/bash
cd /home/user/SpinalTap/.claude/worktrees/start && pnpm build > /tmp/claude-0/s/999399459739/scratchpad/start3/b-po.log 2>&1 && mv packages/app/dist /tmp/claude-0/s/999399459739/scratchpad/start3/po
cd /tmp/claude-0/s/999399459739/scratchpad/start3/przed-wt && pnpm build > /tmp/claude-0/s/999399459739/scratchpad/start3/b-przed.log 2>&1 && mv packages/app/dist /tmp/claude-0/s/999399459739/scratchpad/start3/przed
echo koniec
