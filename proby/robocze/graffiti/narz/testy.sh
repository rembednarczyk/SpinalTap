#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; cd /home/user/SpinalTap/.claude/worktrees/graffiti; export VITEST_MAX_WORKERS=2; L=$S/graffiti/narz/testy.log
/home/user/bin/seki-heavy timeout 840 pnpm exec vitest run "$@" > $L 2>&1; echo KONIEC $? >> $L
