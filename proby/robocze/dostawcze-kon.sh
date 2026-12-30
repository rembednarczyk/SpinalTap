cd /home/user/SpinalTap/.claude/worktrees/dostawcze; export VITEST_MAX_WORKERS=2
r() { timeout 900 /home/user/bin/seki-heavy pnpm exec vitest run "$@" 2>&1 | grep -E "×|Tests |Error|came|hashes" | cut -c1-170; }
r packages/sim/test/traffic-order.test.ts tools/test-related/test/select.test.ts
r packages/sim/test/traffic-asked.test.ts packages/sim/test/traffic-layers.test.ts packages/sim/test/traffic-golden.test.ts
r tools/glitch-scan/test/van-lines.test.ts tools/glitch-scan/test/lane-clear.test.ts packages/sim/test/van-line.test.ts packages/sim/test/baked-terrain.test.ts
r $(grep -v traffic-order /tmp/claude-0/s/999399459739/scratchpad/dostawcze-p-aj)
timeout 1200 /home/user/bin/seki-heavy pnpm hashes:check > /tmp/claude-0/s/999399459739/scratchpad/dostawcze-hashes.log 2>&1; echo hashes $?
echo KONIEC
