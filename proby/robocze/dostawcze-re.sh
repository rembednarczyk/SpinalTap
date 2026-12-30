cd /home/user/SpinalTap/.claude/worktrees/dostawcze; S=/tmp/claude-0/s/999399459739/scratchpad
timeout 200 pnpm exec vitest run packages/sim/test/van-table.test.ts tools/glitch-scan/test/van-lines.test.ts 2>&1 | grep -vE "✓" | tail -40
timeout 200 pnpm exec vitest run tools/test-related/test/select.test.ts --reporter=verbose 2>&1 | grep -E "traffic's traces|Tests|Files"
timeout 300 pnpm exec vitest run tools/glitch-scan/test/glitch-scan.test.ts -t "furniture-overlap" --reporter=verbose 2>&1 | grep -E "✓|×|Tests|Files|Error"
echo KONIEC; uptime
