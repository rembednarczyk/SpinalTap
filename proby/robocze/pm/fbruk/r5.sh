#!/bin/bash
# r5.sh <n> [opcje]
B=/tmp/claude-0/s/999399459739/scratchpad/pm/fbruk; n=$1; l=${L:-r5a.json}; shift
cd /home/user/SpinalTap/.claude/worktrees/bruk
/home/user/bin/seki-heavy timeout 600 pnpm podglad $B/$l --out $B/$n "$@" > $B/$n.log 2>&1
tail -5 $B/$n.log; cd $B; python3 turkus.py $n/prog.png 2>/dev/null; python3 -I karp.py $n
