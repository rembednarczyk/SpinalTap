P=/tmp/claude-0/s/999399459739/scratchpad/pm/nogi1; cd /home/user/SpinalTap/.claude/worktrees/nogi
bash $P/n3-mierz.sh po3 oslona-cios3
git checkout ca94e2a44 -- packages/engine/src; bash $P/n3-mierz.sh przed3 oslona-cios3; git checkout HEAD -- packages/engine/src; git status --short | grep -v nogi; echo koniec
