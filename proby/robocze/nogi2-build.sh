S=/tmp/claude-0/s/999399459739/scratchpad; cd /home/user/SpinalTap/.claude/worktrees/nogi
timeout 900 pnpm build > $S/nogi2-build.log 2>&1; echo build $?
rm -rf $S/nogi2-dist-po; cp -r packages/app/dist $S/nogi2-dist-po && rm -rf packages/app/dist; python3 -W ignore $S/nogi2-dist.py; echo koniec
