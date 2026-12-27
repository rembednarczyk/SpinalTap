#!/bin/bash
# p1d2b-run.sh <n> [lista] [dodatkowe]: podgląd z worktree mgla
S=/tmp/claude-0/s/999399459739/scratchpad; cd /home/user/SpinalTap/.claude/worktrees/mgla; mkdir -p $S/pm/p1d2b/pod
/home/user/bin/seki-heavy timeout 600 node tools/zdjecia/src/podglad.ts $S/${2:-p1d2a3-l.json} --out $S/pm/p1d2b/pod/$1 ${@:3} > $S/pm/p1d2b/pod/$1.log 2>&1; echo "rc=$?" >> $S/pm/p1d2b/pod/$1.log; tail -6 $S/pm/p1d2b/pod/$1.log
