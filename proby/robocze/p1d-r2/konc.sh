S=/tmp/claude-0/s/999399459739/scratchpad
until grep -q "^kod" $S/p1d-r2/out/auto.log 2>/dev/null; do sleep 2; done
cd /home/user/SpinalTap/.claude/worktrees/farba
T=packages/engine/test; N=packages/engine/src/npr
node tools/dowod/src/dowod.ts $T/paint-pass.test.ts $T/wall-paint.test.ts $T/dusk-pixel.test.ts $T/light-mark.test.ts $T/city-look-wiring.test.ts packages/app/test/boot-params.test.ts --files $N/toon-shader.ts $N/toon-city.ts $N/scene-passes.ts $N/toon-material-factory.ts $N/grading.ts $N/toon-material.ts packages/engine/src/renderer/screen-fx.ts packages/app/src/boot-params.ts --out $S/p1d-r2/dowod > $S/p1d-r2/out/dowod.log 2>&1; echo "kod $?" >> $S/p1d-r2/out/dowod.log
VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2 timeout 7000 pnpm gates --keep-dist > $S/p1d-r2/out/gates.log 2>&1; echo "kod $?" >> $S/p1d-r2/out/gates.log
