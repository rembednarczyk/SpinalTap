F=/tmp/claude-0/s/999399459739/scratchpad/pm/fokna; cd /home/user/SpinalTap/.claude/worktrees/fokna
for q in "$@"; do /home/user/bin/seki-heavy timeout 700 node /home/user/SpinalTap/.claude/worktrees/narzedzie/tools/zdjecia/src/podglad.ts $F/kon-pod-$q.json --out $F/kp/$N$q; done > $F/kp/$N.log 2>&1
echo KONIEC >> $F/kp/$N.log
