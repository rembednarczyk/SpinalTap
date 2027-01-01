cd /tmp/claude-0/s/999399459739/scratchpad/v-seki-wt; export VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2 OUT=/tmp/claude-0/s/999399459739/scratchpad/v-seki-tmp/stock.txt
/home/user/bin/seki-heavy timeout 800 pnpm exec vitest run packages/engine/test/v-seki-sonda.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v-seki-tmp/sonda.log 2>&1
/home/user/bin/seki-heavy timeout 900 pnpm mutate /tmp/claude-0/s/999399459739/scratchpad/v-seki-tmp/mut.json --out /tmp/claude-0/s/999399459739/scratchpad/v-seki-tmp/mut > /tmp/claude-0/s/999399459739/scratchpad/v-seki-tmp/mut.log 2>&1
D(){ n=$1; shift; /home/user/bin/seki-heavy timeout 600 pnpm dowod "$@" --base origin/main --out /tmp/claude-0/s/999399459739/scratchpad/v-seki-tmp/d-$n > /tmp/claude-0/s/999399459739/scratchpad/v-seki-tmp/d-$n.log 2>&1; }
D lez packages/engine/test/lying-lift.test.ts --files packages/engine/src/renderer/clips/lying-lift.ts packages/engine/src/renderer/clips/lying-lift.generated.ts
D ink tools/blender/test/character-card.test.ts --files packages/narrative/ink/pl/m3-echo.ink
D fpp packages/engine/test/fpp-hands.test.ts --files packages/engine/src/renderer/fpp-hands.ts
D wlosy packages/engine/test/spring-bones.test.ts packages/engine/test/model-still-body.test.ts --files packages/engine/src/renderer/spring-bones.ts
D kurtka packages/engine/test/garment-assets.test.ts --files packages/app/public/garments/jacket-techwear.glb
echo KONIEC >> /tmp/claude-0/s/999399459739/scratchpad/v-seki-tmp/bieg.log
