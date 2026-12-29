#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; cd /home/user/SpinalTap/.claude/worktrees/radiowoz5; export VITEST_MAX_WORKERS=2
/home/user/bin/seki-heavy timeout 880 pnpm exec vitest run packages/sim/test/police- packages/sim/test/traffic-golden packages/sim/test/determinism > $S/rad6/testy-$1.log 2>&1; echo "kod $?" >> $S/rad6/testy-$1.log
