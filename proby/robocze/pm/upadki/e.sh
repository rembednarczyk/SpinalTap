#!/bin/bash
# e.sh <wynik.json>; zmienne KTO STANY STRONY GDZIE FPS
cd /home/user/SpinalTap/.claude/worktrees/upadki; K=/tmp/claude-0/s/999399459739/scratchpad/pm/upadki; cp $K/_sonda-e.test.ts packages/engine/test/
SONDA_OUT=$K/$1 VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 800 pnpm exec vitest run packages/engine/test/_sonda-e.test.ts --testTimeout 800000 2>&1 | grep -E 'rror|passed|fail|Duration' | head; rm -f packages/engine/test/_sonda-e.test.ts
