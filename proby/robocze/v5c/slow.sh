export VITEST_MAX_WORKERS=1
for w in base head; do ( cd /tmp/claude-0/s/999399459739/scratchpad/v-rad5c-$w; rm -f /tmp/claude-0/s/999399459739/scratchpad/v5c/slow-$w-*.txt
 for T in low high; do V_CROWD=low V_TRAFFIC=$T V_SEEDS=4409,4517,6101,6203 V_CASES='[[82,20,-15,8]]' V_OUT=/tmp/claude-0/s/999399459739/scratchpad/v5c/slow-$w-$T.txt pnpm exec vitest run packages/sim/test/v5c-dyn.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v5c/slow-$w-$T.log 2>&1; done ) & done; wait; echo koniec > /tmp/claude-0/s/999399459739/scratchpad/v5c/slow.done
