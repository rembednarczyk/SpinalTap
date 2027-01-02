D=/tmp/claude-0/s/999399459739/scratchpad/pm/dobycie; W=/home/user/SpinalTap/.claude/worktrees/dobycie; cd $D
while [ ! -f r6.ok ]; do sleep 2; done
for p in "f4 strona-po" "r6 strona-r6"; do set -- $p; /home/user/bin/seki-heavy timeout 850 node narz4.mjs shoot $D/$2 $W film3.json $D/k5-$1 przerw-smierc2 karabin-stoi palka-stoi palka-kuca oczy-ostrze; done; touch f5.ok
