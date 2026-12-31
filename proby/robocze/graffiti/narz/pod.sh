#!/bin/bash
# pod.sh <lista> <nr>
S=/tmp/claude-0/s/999399459739/scratchpad; cd /home/user/SpinalTap/.claude/worktrees/graffiti
/home/user/bin/seki-heavy timeout 600 node /home/user/SpinalTap/.claude/worktrees/narzedzie/tools/zdjecia/src/podglad.ts $1 --out $S/graffiti-podglad/$2 > $S/graffiti-podglad$2.log 2>&1; echo KONIEC $? >> $S/graffiti-podglad$2.log
