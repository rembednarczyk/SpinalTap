S=/tmp/claude-0/s/999399459739/scratchpad
for i in 1 2; do for d in /home/user/SpinalTap/.claude/worktrees/dostawcze $S/dostawcze-przed; do cd $d; echo "== $d $(cut -d' ' -f1 /proc/loadavg)"; timeout 150 pnpm exec vitest run packages/sim/test/traffic-order.test.ts --testTimeout=60000 2>&1 | grep -E "ms|Tests|Error"; done; done
echo KONIEC
