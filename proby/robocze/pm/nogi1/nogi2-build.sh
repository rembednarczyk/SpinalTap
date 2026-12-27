P=/tmp/claude-0/s/999399459739/scratchpad/pm/nogi1
cd /home/user/SpinalTap/.claude/worktrees/nogi && timeout 700 pnpm build > $P/build-po2.log 2>&1; echo po $?
rm -rf $P/dist-po; cp -r packages/app/dist $P/dist-po; git rev-parse HEAD > $P/dist-po/sha.txt; git rev-parse HEAD > $P/dist-po.sha
cd /tmp/claude-0/s/999399459739/scratchpad/nogi2-przed && timeout 700 pnpm build > $P/build-przed2.log 2>&1; echo przed $?
rm -rf $P/dist-przed; cp -r packages/app/dist $P/dist-przed; git rev-parse HEAD > $P/dist-przed/sha.txt
echo koniec
