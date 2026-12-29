#!/bin/bash
K=/tmp/claude-0/s/999399459739/scratchpad/klatki; cd /home/user/SpinalTap/.claude/worktrees/klatki; export VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2
while ! grep -q KONIEC3 $K/seria3.log; do sleep 3; done
for n in sim engine; do timeout 900 pnpm mutate $K/mut-$n.json --po $K/mut-$n/mutate.json --out $K/mut2-$n > $K/mut2-$n.log 2>&1; echo "mut2 $n $?"; done
echo KONIEC4
