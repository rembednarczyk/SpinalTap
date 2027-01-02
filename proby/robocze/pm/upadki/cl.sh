#!/bin/bash
# cl.sh <nazwa>: stan spodnicy (sonda g); JAK SEK KTO
K=/tmp/claude-0/s/999399459739/scratchpad/pm/upadki; cd /home/user/SpinalTap/.claude/worktrees/upadki
cp $K/_sonda-g.test.ts packages/engine/test/_sonda-g.test.ts
SONDA_OUT=$K/$1.json VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 600 pnpm exec vitest run packages/engine/test/_sonda-g.test.ts --testTimeout 800000 2>&1 | grep -E 'DBG|rror|passed|fail' | head -5
rm -f /home/user/SpinalTap/.claude/worktrees/upadki/packages/engine/test/_sonda-g.test.ts
