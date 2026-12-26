#!/bin/bash
while kill -0 9053 2>/dev/null; do sleep 5; done
cd /home/user/SpinalTap/.claude/worktrees/glebia
GATES_TSC_JOBS=2 VITEST_MAX_WORKERS=2 timeout 5400 pnpm gates > /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/gates.log 2>&1; echo "KONIEC rc=$?" >> /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/gates.log
