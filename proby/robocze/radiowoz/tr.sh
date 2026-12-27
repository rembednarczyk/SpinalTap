#!/bin/bash
# tr.sh <worktree> <name> <runs>
S=/tmp/claude-0/s/999399459739/scratchpad; cd $1; rm -f $S/radiowoz/$2.jsonl
OUT=$S/radiowoz/$2.jsonl RUNS="$3" timeout 900 /home/user/bin/seki-heavy pnpm exec vitest run packages/sim/test/zz-radiowoz-traf.test.ts > $S/radiowoz/$2.log 2>&1; echo "$2 $?" >> $S/radiowoz/$2.log
