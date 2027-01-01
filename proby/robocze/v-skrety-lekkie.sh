S=/tmp/claude-0/s/999399459739/scratchpad
for d in po przed; do (cd $S/v-skrety-$d; WYNIK=$S/v-skrety-w-$d.txt VITEST_MAX_WORKERS=1 timeout 400 pnpm exec vitest run packages/sim/test/zz-v-wrak.test.ts > $S/v-skrety-w-$d.log 2>&1; echo "wrak $d $?" >> $S/v-skrety-l.kod); done
bash $S/v-skrety-pol.sh
