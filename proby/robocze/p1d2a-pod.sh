#!/bin/bash
# p1d2a-pod.sh <nr> "<look>" <kadry...>
S=/tmp/claude-0/s/999399459739/scratchpad; n=$1; l=$2; shift 2; cd /home/user/SpinalTap/.claude/worktrees/swiatlo
/home/user/bin/seki-heavy timeout 600 node /home/user/SpinalTap/.claude/worktrees/narzedzie/tools/zdjecia/src/podglad.ts "$@" --parametry "weather=rain&look=$l&crowd=off&traffic=off" --godzina ${G:-22} --out $S/pm/p1d2a/pod/$n > $S/pm/p1d2a/pod/$n.log 2>&1; echo "rc=$?" >> $S/pm/p1d2a/pod/$n.log
