S=/tmp/claude-0/s/999399459739/scratchpad
export VITEST_MAX_WORKERS=2
for w in v2-p3a3w v2-p3a3w-base; do cd $S/$w; V2OUT=$S/$w-probe.json timeout 600 pnpm exec vitest run packages/engine/test/v2-probe.test.ts > $S/$w-probe.log 2>&1; echo "$w $?" ; done
cd $S/v2-p3a3w
timeout 600 pnpm exec vitest run packages/engine/test/town-walls-city.test.ts packages/engine/test/town-walls.test.ts packages/engine/test/wall-town.test.ts packages/engine/test/wall-mural.test.ts packages/sim/test/lublin-wall-state.test.ts 2>&1 | tail -20
