cd /home/user/SpinalTap/.claude/worktrees/karp
while ! grep -q '^kod' /tmp/claude-0/s/999399459739/scratchpad/karp-testy2.log; do sleep 5; done
/home/user/bin/seki-heavy timeout 900 pnpm build > /tmp/claude-0/s/999399459739/scratchpad/karp-build.log 2>&1; echo "build $?"
pnpm e2e --bg --out /tmp/claude-0/s/999399459739/scratchpad/karp-e2e e2e/npr-perf.spec.ts -g superstructures
