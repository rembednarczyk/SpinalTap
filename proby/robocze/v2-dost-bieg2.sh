export VITEST_MAX_WORKERS=2
cd /tmp/claude-0/s/999399459739/scratchpad/v2-dost
timeout 420 node tools/dowod/src/mutate.ts /tmp/claude-0/s/999399459739/scratchpad/v2-dost-mut.json --no-lock --out /tmp/claude-0/s/999399459739/scratchpad/v2-dost-mut > /tmp/claude-0/s/999399459739/scratchpad/v2-dost-mut.log 2>&1
for k in 1 2 3; do for w in v2-dost-baza v2-dost; do cd /tmp/claude-0/s/999399459739/scratchpad/$w; V_TAG=$w V_OUT=/tmp/claude-0/s/999399459739/scratchpad/v2-dost-koszt.txt timeout 60 pnpm exec vitest run packages/sim/test/zz-v2koszt.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v2-dost-koszt.log 2>&1; done; done
