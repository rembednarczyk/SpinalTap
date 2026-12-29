cd /tmp/claude-0/s/999399459739/scratchpad/v-koi4-wt; export VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2
E=packages/engine/src; T=packages/engine/test
pnpm dowod $T/koi-pond.test.ts --files $E/npr/toon-rooms.ts $E/npr/wet-mirror.ts $E/renderer/mapcity/cell-plan.ts $E/renderer/mapcity/cell-neon.ts $E/renderer/mapcity/venue-plan.ts $E/renderer/babylon-renderer.ts --base 3d03ec462 --timeout 600 --out /tmp/claude-0/s/999399459739/scratchpad/v-koi4-dow1
pnpm dowod $T/koi-sign.test.ts $T/neon-sources.test.ts $T/facade2077-crown.test.ts $T/facade2077.test.ts --files packages/sim/src/content/interiors.ts $E/renderer/prop-views.ts $E/renderer/mapcity/neon-sources.ts $E/renderer/mapcity/facade2077/balcony.ts --base 3d03ec462 --timeout 600 --out /tmp/claude-0/s/999399459739/scratchpad/v-koi4-dow2
pnpm mutate /tmp/claude-0/s/999399459739/scratchpad/v-koi4-mut.json --timeout 600 --out /tmp/claude-0/s/999399459739/scratchpad/v-koi4-mut
echo KONIEC
