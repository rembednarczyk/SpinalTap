export VITEST_MAX_WORKERS=2
cd /tmp/claude-0/s/999399459739/scratchpad/v-obe3-h
/home/user/bin/seki-heavy timeout 300 pnpm -s dowod packages/sim/test/round-cars.test.ts --files packages/sim/src/systems/ai/round-cars.ts --base origin/main --out /tmp/claude-0/s/999399459739/scratchpad/v-obe3-out/d65 > /tmp/claude-0/s/999399459739/scratchpad/v-obe3-out/d65.log 2>&1
/home/user/bin/seki-heavy timeout 300 pnpm -s dowod packages/sim/test/police-crew-blocked.test.ts --files packages/sim/src/world/police-crew.ts --base origin/main --out /tmp/claude-0/s/999399459739/scratchpad/v-obe3-out/d66 > /tmp/claude-0/s/999399459739/scratchpad/v-obe3-out/d66.log 2>&1
export V_MODE=korek V_N=4,6 V_SEEDS=101 V_SC='[[5,40],[30,45],[60,40],[12,60]]'
for k in 1 2; do for w in b h; do cd /tmp/claude-0/s/999399459739/scratchpad/v-obe3-$w; /home/user/bin/seki-heavy timeout 300 pnpm -s sonda /tmp/claude-0/s/999399459739/scratchpad/v-obe3-n.ts --no-lock --timeout 280 --out /tmp/claude-0/s/999399459739/scratchpad/v-obe3-out/k-$w-$k > /tmp/claude-0/s/999399459739/scratchpad/v-obe3-out/k-$w-$k.log 2>&1; done; done; echo KONIEC > /tmp/claude-0/s/999399459739/scratchpad/v-obe3-out/k.koniec
