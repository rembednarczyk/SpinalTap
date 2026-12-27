#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; out=$S/nogi3-bench.txt; rm -f $out
one() { cd $1 && BENCH_SIDE=$2 BENCH_OUT=$out VITEST_MAX_WORKERS=1 timeout 120 pnpm exec vitest run packages/engine/test/nogi3-bench.test.ts >/dev/null 2>&1; }
A=$S/nogi3-baza; B=/home/user/SpinalTap/.claude/worktrees/nogi
for i in 1 2 3 4 5 6; do one $A A; one $B B; one $B B; one $A A; done
