S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2; cd $S/v-obch
timeout 1500 pnpm -s mutate $S/v-obch-out/mut.json --out $S/v-obch-out/mut > $S/v-obch-out/mut.log 2>&1; echo KONIEC > $S/v-obch-out/mut.koniec
