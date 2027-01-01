S=/tmp/claude-0/s/999399459739/scratchpad; A=$1; N=$2; export KONCE=$S/skrety/konce.json ZAKRES=$A ZIARNA=$3
for d in przed po; do (cd $S/v-skrety-$d; WYNIK=$S/v-skrety-s-$d.txt VITEST_MAX_WORKERS=1 timeout 850 pnpm exec vitest run packages/sim/test/zz-v-sonda.test.ts > $S/v-skrety-s-$d-$N.log 2>&1; echo "kod $d $N $?" >> $S/v-skrety-s.kod) & done; wait
