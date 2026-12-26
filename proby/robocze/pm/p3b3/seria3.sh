#!/bin/bash
# mutacje w czterech częściach, po seria2; każda na własnym worktree narzędzia
S=/tmp/claude-0/s/999399459739/scratchpad; P=$S/pm/p3b3
until [ -f $P/seria2-2.done ]; do sleep 2; done
cd /home/user/SpinalTap/.claude/worktrees/lampiony
for i in 0 1 2 3; do VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 1500 pnpm -s mutate $S/p3b3-m$i.json --out $S/p3b3-mout$i > $S/p3b3-m$i.log 2>&1; echo "KONIEC $?" >> $S/p3b3-m$i.log; done
echo KONIEC > $P/seria3.done
