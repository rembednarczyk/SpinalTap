S=/tmp/claude-0/s/999399459739/scratchpad
cd /home/user/SpinalTap/.claude/worktrees/farba
T=packages/engine/test; N=packages/engine/src/npr
node tools/dowod/src/dowod.ts $T/paint-pass.test.ts $T/wall-paint.test.ts $T/film-curve.test.ts $T/paint-look.test.ts --base fe48ea09b --files $N/toon-shader.ts $N/toon-material-factory.ts $N/toon-material.ts $N/film-curve.ts $N/light-mark.ts packages/engine/src/renderer/screen-fx.ts --out $S/p1d-r2/dowod2 > $S/p1d-r2/out/dowod2.log 2>&1; echo "kod $?" >> $S/p1d-r2/out/dowod2.log
uptime > $S/p1d-r2/out/e2e.log
E2E_PORT=4793 /home/user/bin/seki-heavy timeout 1500 pnpm e2e e2e/npr-perf.spec.ts --output=/dev/shm/p1d-e2e >> $S/p1d-r2/out/e2e.log 2>&1; echo "kod $?" >> $S/p1d-r2/out/e2e.log; uptime >> $S/p1d-r2/out/e2e.log
