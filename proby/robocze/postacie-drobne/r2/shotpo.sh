M=/tmp/claude-0/s/999399459739/scratchpad/pd-main; W=/home/user/SpinalTap/.claude/worktrees/postacie-drobne
cd $M; git checkout -q HEAD -- packages/engine/src; cp -r $W/packages/engine/src/. packages/engine/src/
timeout 1500 bash /tmp/claude-0/s/999399459739/scratchpad/postacie-drobne/r2/shot.sh $1 $2 2>&1 | tail -3
git checkout -q HEAD -- packages/engine/src
