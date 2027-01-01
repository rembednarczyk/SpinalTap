S=/tmp/claude-0/s/999399459739/scratchpad; O=$S/v-obch2-out; export VITEST_MAX_WORKERS=2
while [ ! -f $O/dowod.koniec ]; do sleep 3; done
for p in s z; do for w in h b; do cd $S/w-obch2-$w; /home/user/bin/seki-heavy timeout 620 pnpm -s sonda $O/v-obch2-$p.ts --no-lock --timeout 600 --out $O/$p-$w > $O/$p-$w.log 2>&1; done; done
cd $S/w-obch2-h; /home/user/bin/seki-heavy timeout 620 pnpm -s sonda $O/v-obch2-d.ts --no-lock --timeout 600 --out $O/d-h > $O/d-h.log 2>&1; echo KONIEC > $O/b.koniec
