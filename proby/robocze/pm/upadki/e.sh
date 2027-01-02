#!/bin/bash
# e.sh <wynik.json>; zmienne KTO STANY STRONY GDZIE FPS
cd /home/user/SpinalTap/.claude/worktrees/upadki; K=/tmp/claude-0/s/999399459739/scratchpad/pm/upadki; cp $K/_sonda-e.test.ts packages/engine/test/
SONDA_OUT=$K/$1 VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 800 pnpm exec vitest run packages/engine/test/_sonda-e.test.ts --testTimeout 800000 2>&1 | grep -E 'DBG|rror|passed|fail|Duration' | head -${GLOW:-10}; rm -f packages/engine/test/_sonda-e.test.ts
