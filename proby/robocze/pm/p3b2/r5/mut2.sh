cd /home/user/SpinalTap/.claude/worktrees/glebia; export VITEST_MAX_WORKERS=2
for i in $(seq 0 $(($(cat /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/r5/ng)-1))); do /home/user/bin/seki-heavy timeout 900 node tools/dowod/src/mutate.ts /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/r5/n$i.json --out /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/r5/nout$i > /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/r5/n$i.log 2>&1; echo KONIEC $? >> /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/r5/n$i.log; done
echo WSZYSTKO > /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/r5/mut2.done
