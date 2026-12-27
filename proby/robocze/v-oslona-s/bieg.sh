S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-oslona
F="packages/engine/src/renderer/clips/cover-clips.ts packages/sim/src/presentation/render-sync.ts packages/sim/src/systems/ai/ganger-cover.ts packages/sim/src/world/vehicle/car-seat.ts"
for v in po przed; do
  [ $v = przed ] && for f in $F; do git show 3dc2928d0:$f > $f; done
  SONDA=$S/v-oslona-s/sim-$v pnpm exec vitest run packages/sim/test/v-oslona-sonda.test.ts 2>&1 | tail -12
  SONDA=$S/v-oslona-s/eng-$v SONDA_IN=$S/v-oslona-s/sim-$v pnpm exec vitest run packages/engine/test/v-oslona-sonda.test.ts 2>&1 | tail -12
done
git checkout -- packages
