cd /home/user/SpinalTap/.claude/worktrees/fokna; P=/tmp/claude-0/s/999399459739/scratchpad/pm/fokna; H=$(git rev-parse HEAD)
timeout 900 pnpm --filter @seki/app build > $P/build.log 2>&1; echo build $?
rm -rf $P/dist-po && cp -r packages/app/dist $P/dist-po && echo $H > $P/dist-po/SHA.txt && rm -rf packages/app/dist; echo KONIEC
