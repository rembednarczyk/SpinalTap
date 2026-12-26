S=/tmp/claude-0/s/999399459739/scratchpad
until ! kill -0 6143 2>/dev/null; do sleep 3; done
grep -q "built in" $S/p1d-r2/out/build.log || exit 1
rm -rf /tmp/claude-0/s/999399459739/scratchpad/pm/p1d/dist-r2
cp -r /home/user/SpinalTap/.claude/worktrees/farba/packages/app/dist $S/pm/p1d/dist-r2
bash $S/p1d-r2/run3.sh
