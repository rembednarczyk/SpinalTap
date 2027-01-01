S=/tmp/claude-0/s/999399459739/scratchpad
for k in 1 2 3 4; do for d in przed po; do (cd $S/v-skrety-$d; T=$d WYNIK=$S/v-skrety-koszt.txt VITEST_MAX_WORKERS=1 timeout 300 pnpm exec vitest run packages/sim/test/zz-v-koszt.test.ts > $S/v-skrety-koszt-$d.log 2>&1; echo "koszt $d $?" >> $S/v-skrety-l.kod); done; done
