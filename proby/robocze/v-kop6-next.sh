S=/tmp/claude-0/s/999399459739/scratchpad
while [ ! -f $S/v-kop6.done ]; do sleep 3; done
/home/user/bin/seki-heavy bash $S/v-kop6-sim.sh HEAD
/home/user/bin/seki-heavy bash $S/v-kop6-sim.sh main
cd $S/v-kop6-baza
cp $S/v-kop6-mut.json $S/v-kop6-HEAD/v-kop6-mut.json
cd $S/v-kop6-HEAD; /home/user/bin/seki-heavy timeout 1100 node tools/dowod/src/mutate.ts v-kop6-mut.json --no-lock --no-baseline --out $S/v-kop6-mut > $S/v-kop6-mut.log 2>&1
echo KONIEC-NEXT
