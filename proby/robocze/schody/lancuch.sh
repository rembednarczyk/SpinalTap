cd /home/user/SpinalTap/.claude/worktrees/schody
while ! grep -q "^KOD" /tmp/claude-0/s/999399459739/scratchpad/schody/scan2.log; do sleep 5; done
timeout 3000 pnpm map:przelicz --out /tmp/claude-0/s/999399459739/scratchpad/schody-przelicz3 > /tmp/claude-0/s/999399459739/scratchpad/schody-przelicz3.log 2>&1; echo "PRZELICZ $?" > /tmp/claude-0/s/999399459739/scratchpad/schody/lancuch.log
timeout 1700 /home/user/bin/seki-heavy env GLITCH_BASELINE=accept timeout 1500 pnpm -s scan:tiles 3_1 > /tmp/claude-0/s/999399459739/scratchpad/schody/scan3.log 2>&1; echo "SCAN $?" >> /tmp/claude-0/s/999399459739/scratchpad/schody/lancuch.log
echo KOD >> /tmp/claude-0/s/999399459739/scratchpad/schody/lancuch.log
