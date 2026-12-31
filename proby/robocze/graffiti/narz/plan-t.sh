#!/bin/bash
cd /home/user/SpinalTap/.claude/worktrees/graffiti; N=/tmp/claude-0/s/999399459739/scratchpad/graffiti/narz; rm -f $N/hand.log
VITEST_MAX_WORKERS=2 timeout 600 pnpm exec vitest run "$@" > $N/hand.log 2>&1; echo KONIEC $? >> $N/hand.log
