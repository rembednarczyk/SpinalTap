#!/bin/bash
# pod.sh <n> [opcje]: podglad do p<n> i pomiar
B=/tmp/claude-0/s/999399459739/scratchpad/pm/fbruk; n=$1; shift
cd /home/user/SpinalTap/.claude/worktrees/bruk
/home/user/bin/seki-heavy timeout 600 pnpm podglad $B/${PJ:-pod.json} --out $B/p$n "$@" > $B/p$n.log 2>&1
grep -iE "razem|błąd|error|start" $B/p$n.log | head -5; cd $B; python3 -I miara.py p$n | tee p$n.txt
