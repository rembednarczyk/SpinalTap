S=/tmp/claude-0/s/999399459739/scratchpad; O=$S/v-obch2-out; export VITEST_MAX_WORKERS=2; while [ ! -f $O/b.koniec ] || [ ! -f $O/a.koniec ]; do sleep 3; done
cd $S/w-obch2-h; timeout 1500 pnpm -s mutate $O/mut.json --out $O/mut > $O/mut.log 2>&1; echo KONIEC > $O/mut.koniec
