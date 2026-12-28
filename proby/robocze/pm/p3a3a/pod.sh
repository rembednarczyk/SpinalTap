#!/bin/bash
# pod.sh lista wyj [opcje]
P=/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3a
cd /home/user/SpinalTap/.claude/worktrees/malunek
/home/user/bin/seki-heavy timeout 600 node /home/user/SpinalTap/.claude/worktrees/narzedzie/tools/zdjecia/src/podglad.ts $P/$1.json --out $P/pod/$2 ${@:3} > $P/$2.log 2>&1; echo rc=$? >> $P/$2.log; tail -8 $P/$2.log
