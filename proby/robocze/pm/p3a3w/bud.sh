cd /home/user/SpinalTap/.claude/worktrees/dzielnice; P=/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3w
/home/user/bin/seki-heavy timeout 400 pnpm build > $P/build.log 2>&1; r=$?; echo build rc=$r; [ $r = 0 ] || { tail -20 $P/build.log; exit 1; }
rm -rf $P/dist-po; cp -r packages/app/dist $P/dist-po; git rev-parse HEAD > $P/dist-po.sha; git diff --quiet || echo brudne >> $P/dist-po.sha
