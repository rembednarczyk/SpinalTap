#!/bin/bash
# $1 = katalog wyniku
cd /home/user/SpinalTap/.claude/worktrees/okna
export OKNA_OUT=$1 VITEST_MAX_WORKERS=2
/home/user/bin/seki-heavy timeout 1500 pnpm exec vitest run packages/engine/test/zz-okna.test.ts > $1/log.txt 2>&1
echo "kod $?" >> $1/log.txt
