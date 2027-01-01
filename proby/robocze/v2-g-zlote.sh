S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2
for w in po licz; do cd $S/v2-grzezna-$w; timeout 400 pnpm exec vitest run packages/sim/test/police-unit-golden.test.ts > $S/v2-grzezna-out/zlote-$w.log 2>&1; done; echo KONIEC-ZLOTE >> $S/v2-grzezna-seria.log
