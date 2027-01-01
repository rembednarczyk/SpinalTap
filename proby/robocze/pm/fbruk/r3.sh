#!/bin/bash
# r3.sh <n> <lista> [opcje]
B=/tmp/claude-0/s/999399459739/scratchpad/pm/fbruk; n=$1; l=$2; shift 2
cd /home/user/SpinalTap/.claude/worktrees/bruk
/home/user/bin/seki-heavy timeout 600 pnpm podglad $B/$l --out $B/$n "$@" > $B/$n.log 2>&1
tail -4 $B/$n.log; cd $B; python3 -I turkus.py $n/prog.png
