cd /home/user/SpinalTap/.claude/worktrees/cien-c4
for i in 1 2 3 4; do VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 890 pnpm exec vitest run packages/engine/test --shard=$i/4 > /tmp/claude-0/s/999399459739/scratchpad/c4/testy-$i.log 2>&1; done
echo koniec > /tmp/claude-0/s/999399459739/scratchpad/c4/testy.done
