cd /home/user/SpinalTap/.claude/worktrees/fokna
/home/user/bin/seki-heavy timeout 900 pnpm --filter @seki/app build > /tmp/claude-0/s/999399459739/scratchpad/pm/fokna/build.log 2>&1 && rm -rf /tmp/claude-0/s/999399459739/scratchpad/pm/fokna/dist-po && cp -r packages/app/dist /tmp/claude-0/s/999399459739/scratchpad/pm/fokna/dist-po && git rev-parse HEAD > /tmp/claude-0/s/999399459739/scratchpad/pm/fokna/dist-po/SHA.txt && echo OK > /tmp/claude-0/s/999399459739/scratchpad/pm/fokna/build.stan || echo BLAD > /tmp/claude-0/s/999399459739/scratchpad/pm/fokna/build.stan
rm -rf packages/app/dist
