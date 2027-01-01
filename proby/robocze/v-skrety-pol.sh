S=/tmp/claude-0/s/999399459739/scratchpad; export LISTA=$S/v-skrety-lista.json; rm -f $LISTA $S/v-skrety-pol-*.txt
for d in po przed; do (cd $S/v-skrety-$d; WYNIK=$S/v-skrety-pol-$d.txt VITEST_MAX_WORKERS=2 timeout 420 pnpm exec vitest run packages/sim/test/zz-v-pol.test.ts > $S/v-skrety-pol-$d.log 2>&1; echo "kod pol $d $?" >> $S/v-skrety-s.kod); done
