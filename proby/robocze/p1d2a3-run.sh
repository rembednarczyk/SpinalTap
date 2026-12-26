#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; cd /home/user/SpinalTap/.claude/worktrees/swiatlo
/home/user/bin/seki-heavy timeout 600 node /home/user/SpinalTap/.claude/worktrees/narzedzie/tools/zdjecia/src/podglad.ts $S/${2:-p1d2a3-l.json} --out $S/pm/p1d2a/pod/$1 > $S/pm/p1d2a/pod/$1.log 2>&1; echo "rc=$?" >> $S/pm/p1d2a/pod/$1.log
