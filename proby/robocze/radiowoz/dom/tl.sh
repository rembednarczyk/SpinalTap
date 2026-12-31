#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; D=$S/radiowoz/dom; cd /home/user/SpinalTap/.claude/worktrees/radiowoz
until grep -q '^rc' $D/testy4.log; do sleep 5; done
GATES_TSC_JOBS=2 VITEST_MAX_WORKERS=2 pnpm gates --only typecheck,lint --out $S/radiowoz-gates1 > $D/tl.log 2>&1; echo "rc $?" >> $D/tl.log
