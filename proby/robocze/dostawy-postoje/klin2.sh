#!/bin/bash
# klin2.sh <worktree> <nazwa> <regex> <ziarna>; równolegle 2 części
O=/tmp/claude-0/s/999399459739/scratchpad/dostawy-postoje; cd $1; rm -f $O/$2.jsonl
for q in 0 1; do P_PART=$q/2 P_RE="$3" P_SEEDS=$4 P_OUT=$O/$2.jsonl timeout 1000 pnpm exec vitest run packages/sim/test/zz-klin2.test.ts > $O/$2-$q.log 2>&1 & done; wait; echo koniec >> $O/$2-0.log
