#!/bin/bash
cd /home/user/SpinalTap/.claude/worktrees/schody3
pnpm mutate docs/mutacje/schody-zbocza.json --auto-linie --auto-progi --max 130 --base origin/main --ci --po /tmp/claude-0/s/999399459739/scratchpad/schody3-mut2/mutate.json --out /tmp/claude-0/s/999399459739/scratchpad/schody3-mut3 > /tmp/claude-0/s/999399459739/scratchpad/schody3-mut3.log 2>&1; echo "mut $?" > /tmp/claude-0/s/999399459739/scratchpad/schody3/mut.stan
