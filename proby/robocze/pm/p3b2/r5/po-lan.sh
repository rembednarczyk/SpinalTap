while ! grep -q WSZYSTKO /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/r5/lan.log; do sleep 3; done
cd /home/user/SpinalTap/.claude/worktrees/glebia; rm -rf packages/app/dist; cp -r /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/dist-r5 packages/app/dist
pnpm e2e --bg --out /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/r5/e2e e2e/npr-perf.spec.ts -g "superstructures of 2077 over" --update-snapshots=all > /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/r5/e2e-start.log 2>&1
echo START >> /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/r5/e2e-start.log
