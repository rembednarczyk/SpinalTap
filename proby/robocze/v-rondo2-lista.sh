S=/tmp/claude-0/s/999399459739/scratchpad; export SC='[[2505,255,85,217,-3,0.785],[2505,255,85,216.3,-1.5,1.57]]'
for p in "v-rondo2 k" "v-rondo2-main m"; do set -- $p; (cd $S/$1; f=packages/sim/test/zz-v-lista-$2.test.ts; cp $S/v-rondo2-lista.test.ts $f; WYNIK=$S/v-rondo2-lista-$2.txt VITEST_MAX_WORKERS=1 timeout 600 pnpm exec vitest run $f > $S/v-rondo2-lista-$2.log 2>&1; rm -f $f) & done; wait
