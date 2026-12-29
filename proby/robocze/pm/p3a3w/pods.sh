# pod.sh <lista.json> <katalog>
cd /home/user/SpinalTap/.claude/worktrees/dzielnice; P=/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3w
/home/user/bin/seki-heavy timeout 800 node /home/user/SpinalTap/.claude/worktrees/narzedzie/tools/zdjecia/src/podglad.ts $P/$1 --sam-shader --out $P/$2 > $P/$2.log 2>&1; echo rc=$? >> $P/$2.log
