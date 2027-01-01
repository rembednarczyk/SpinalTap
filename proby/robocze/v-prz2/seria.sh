S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2; O=$S/v-prz2
while kill -0 $1 2>/dev/null; do sleep 5; done
for p in 0,1,2 3,5,6; do for w in po przed; do cd $S/v-przewrot-$w/tools/animations/src/porownaj/vfilm; /home/user/bin/seki-heavy timeout 900 node vfilm.ts $O/film/$w $p; done; done
for w in po przed; do cd $S/v-przewrot-$w; rm -f $O/land-$w.txt $O/arms-$w.txt
OUTP=$O/land-$w.txt /home/user/bin/seki-heavy timeout 900 pnpm exec vitest run packages/engine/test/v-land.test.ts 2>&1 | tail -8
OUTP=$O/arms-$w.txt /home/user/bin/seki-heavy timeout 400 pnpm exec vitest run packages/engine/test/v-arms.test.ts 2>&1 | tail -8
done; echo SERIA-GOTOWE
