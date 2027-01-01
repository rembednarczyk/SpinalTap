S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2
for d in wt main; do cd $S/v-lad-$d; rm -f $S/v-lad-reka-$d.txt; OUTP=$S/v-lad-reka-$d.txt /home/user/bin/seki-heavy timeout 500 pnpm exec vitest run packages/engine/test/v-lad-reka.test.ts > $S/v-lad-reka-$d.log 2>&1; done; echo GOTOWE > $S/v-lad-3.done
