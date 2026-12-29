export VITEST_MAX_WORKERS=1
rm -f /tmp/claude-0/s/999399459739/scratchpad/v2-lezacy2-{po,przed}.txt
(cd /tmp/claude-0/s/999399459739/scratchpad/v2-lezacy2-wt && VOUT=/tmp/claude-0/s/999399459739/scratchpad/v2-lezacy2-po.txt timeout 800 pnpm exec vitest run packages/engine/test/v2-probe.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v2-lezacy2-po.log 2>&1) &
(cd /tmp/claude-0/s/999399459739/scratchpad/v2-lezacy2-base && VOUT=/tmp/claude-0/s/999399459739/scratchpad/v2-lezacy2-przed.txt timeout 800 pnpm exec vitest run packages/engine/test/v2-probe.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v2-lezacy2-przed.log 2>&1) &
wait; echo KONIEC >> /tmp/claude-0/s/999399459739/scratchpad/v2-lezacy2-po.log
