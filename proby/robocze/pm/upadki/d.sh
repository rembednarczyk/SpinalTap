#!/bin/bash
# d.sh <wynik> <strony> [kto] [klatki] [krok]
cd /home/user/SpinalTap/.claude/worktrees/upadki; K=/tmp/claude-0/s/999399459739/scratchpad/pm/upadki; cp $K/_sonda-d.test.ts packages/engine/test/
SONDA_OUT=$K/$1 STRONY=$2 KTO=${3:-kaito,hana} KL=${4:-200} KROK=${5:-3} VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 600 pnpm exec vitest run packages/engine/test/_sonda-d.test.ts --testTimeout 600000 2>&1 | grep -E 'rror|passed|fail|Duration'; rm -f packages/engine/test/_sonda-d.test.ts
