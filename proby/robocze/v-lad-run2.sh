S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2
while [ ! -e $S/v-lad-A.done ]; do sleep 5; done
one() { # dir out file env
 cd $S/v-lad-$1; rm -f $S/v-lad-$2-$1.txt; env OUTP=$S/v-lad-$2-$1.txt "${@:4}" /home/user/bin/seki-heavy timeout 800 pnpm exec vitest run packages/engine/test/$3 > $S/v-lad-$2-$1.log 2>&1; echo KONIEC $? >> $S/v-lad-$2-$1.log; }
for d in wt main; do one $d sim v-lad-sim.test.ts MOJE=1 SEED=31; done
for d in wt main; do one $d inne v-lad-inne.test.ts IDS=4200; done
one wt simA v-lad-sim.test.ts SEED=7; one main simA v-lad-sim.test.ts SEED=7
cd $S/v-lad-wt; pnpm dowod packages/engine/test/roll-landing.test.ts --files packages/engine/src/renderer/clips/{air-clips,cut-blow,full-feet,full-lean,roll-at,upper-clips}.ts --base origin/main --out $S/v-lad-dowod > $S/v-lad-dowod.log 2>&1
echo GOTOWE > $S/v-lad-2.done
