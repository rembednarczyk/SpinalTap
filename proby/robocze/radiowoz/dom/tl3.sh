#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; cd /home/user/SpinalTap/.claude/worktrees/radiowoz
GATES_TSC_JOBS=2 VITEST_MAX_WORKERS=2 pnpm gates --only typecheck,lint --out $S/radiowoz-gates2 > $S/radiowoz/dom/tl3.log 2>&1; echo "rc $?" >> $S/radiowoz/dom/tl3.log
