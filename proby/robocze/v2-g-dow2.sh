S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2; cd $S/v2-grzezna-po
timeout 1500 pnpm -s dowod packages/sim/test/crowd-alchemia-lanes.test.ts --files packages/sim/src/content/crowd.ts packages/sim/src/content/alchemia/plaza.ts --base origin/main --out $S/v2-grzezna-out/dowod-tlum > $S/v2-grzezna-out/dowod-tlum.log 2>&1; echo "dowod tlum $?" >> $S/v2-grzezna-seria.log
/home/user/bin/seki-heavy timeout 850 pnpm -s hashes:check > $S/v2-grzezna-out/hashe.log 2>&1; echo "hashe $?" >> $S/v2-grzezna-seria.log
