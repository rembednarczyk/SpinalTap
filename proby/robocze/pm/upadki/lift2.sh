#!/bin/bash
# lift2.sh [kto] [strony]: podniesienia nowych upadków, do skutku
cd /home/user/SpinalTap/.claude/worktrees/upadki; K=/tmp/claude-0/s/999399459739/scratchpad/pm/upadki; cp $K/_lift.test.ts packages/engine/test/; rm -f $K/lift5.txt
LOG=$K/lift5.txt KTO=$1 STRONY=${2:-headBack,side,crouch,crouchFront} VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 1500 pnpm exec vitest run packages/engine/test/_lift.test.ts --testTimeout 1500000 2>&1 | grep -E "rror|failed|passed"; rm packages/engine/test/_lift.test.ts; cat $K/lift5.txt
