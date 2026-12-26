S=/tmp/claude-0/s/999399459739/scratchpad; R=$S/p1d-r3
cd /home/user/SpinalTap/.claude/worktrees/farba
T=packages/engine/test; N=packages/engine/src/npr
VITEST_MAX_WORKERS=2 node tools/dowod/src/dowod.ts $T/paint-pass.test.ts $T/wall-paint.test.ts $T/paint-look.test.ts --base f82846ffc --files $N/wall-paint.ts $N/toon-shader.ts $N/toon-city.ts $N/toon-material.ts $N/paint-look.ts --out $R/dowod > $R/dowod.log 2>&1; echo "kod $?" >> $R/dowod.log
uptime > $R/e2e.log
E2E_PORT=4793 /home/user/bin/seki-heavy timeout 1500 pnpm e2e e2e/npr-perf.spec.ts --output=/dev/shm/p1d-e2e >> $R/e2e.log 2>&1; echo "kod $?" >> $R/e2e.log; uptime >> $R/e2e.log
