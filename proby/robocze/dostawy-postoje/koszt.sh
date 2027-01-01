#!/bin/bash
O=/tmp/claude-0/s/999399459739/scratchpad/dostawy-postoje; rm -f $O/koszt-*.txt
for k in $(seq ${1:-4}); do for t in przed:/tmp/claude-0/s/999399459739/scratchpad/dostawy-main po:/home/user/SpinalTap/.claude/worktrees/dostawy; do (cd ${t#*:}; V_OUT=$O/koszt-${t%%:*}.txt timeout 200 pnpm exec vitest run packages/sim/test/zz-koszt.test.ts >/dev/null 2>&1); done; done
