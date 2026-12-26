while kill -0 21805 2>/dev/null; do sleep 2; done
bash /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/r5/bud.sh /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/dist-r5
cp /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/r5/bud.log /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/r5/bud6.log
bash /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/r5/zdj5.sh p3b2/dist-r5 p3b2/r5/po
cd /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/..
/home/user/bin/seki-heavy timeout 900 node zdj.mjs p3b2/dist-r5 p3b2/r5/m5 "weather=clear&look=full,elewacje" 22 mu0,mu1,mu2 p3b2/r5/k5.json
/home/user/bin/seki-heavy timeout 900 node p3b2/zero.mjs p3b2/dist-r5 p3b2/r5/z5 'weather=clear' 22 polnoc,gora
cd /home/user/SpinalTap/.claude/worktrees/glebia; rm -rf /home/user/SpinalTap/.claude/worktrees/glebia/packages/app/dist; cp -r /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/dist-r5 packages/app/dist
pnpm e2e --bg --out /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/r5/e2e e2e/npr-perf.spec.ts -g "superstructures of 2077 over" --update-snapshots=all > /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/r5/e2e-start.log 2>&1
echo WSZYSTKO
