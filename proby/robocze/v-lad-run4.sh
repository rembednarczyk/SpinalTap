S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2
for d in wt main; do cd $S/v-lad-$d; rm -f $S/v-lad-k2-$d.txt; KUCA2=1 FULL=true SEED=12 OUTP=$S/v-lad-k2-$d.txt /home/user/bin/seki-heavy timeout 500 pnpm exec vitest run packages/engine/test/v-lad-sim2.test.ts > $S/v-lad-k2-$d.log 2>&1; done; echo GOTOWE > $S/v-lad-4.done
