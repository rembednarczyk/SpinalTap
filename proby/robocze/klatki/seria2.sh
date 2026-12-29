#!/bin/bash
K=/tmp/claude-0/s/999399459739/scratchpad/klatki; cd $K
while ! grep -q KONIEC seria.log; do sleep 3; done
bash bieg.sh dist-po po dlugie jazda 21
cd /home/user/SpinalTap/.claude/worktrees/klatki; export VITEST_MAX_WORKERS=2
for n in sim engine; do timeout 1500 pnpm mutate $K/mut-$n.json --out $K/mut-$n > $K/mut-$n.log 2>&1; echo "mut $n $?"; done
echo KONIEC2
