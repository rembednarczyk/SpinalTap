#!/bin/bash
# c.sh <plik wyniku> <strony> [kto]
cd /home/user/SpinalTap/.claude/worktrees/upadki; K=/tmp/claude-0/s/999399459739/scratchpad/pm/upadki; cp $K/_sonda-c.test.ts packages/engine/test/; rm -f $K/$1
SONDA_OUT=$K/$1 STRONY=$2 KTO=${3:-kaito,hana} VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 300 pnpm exec vitest run packages/engine/test/_sonda-c.test.ts --testTimeout 300000 2>&1 | grep -E 'rror|passed|fail'
