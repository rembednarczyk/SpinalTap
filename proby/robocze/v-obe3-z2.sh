export VITEST_MAX_WORKERS=2; O=/tmp/claude-0/s/999399459739/scratchpad/v-obe3-out
for w in h b; do cd /tmp/claude-0/s/999399459739/scratchpad/v-obe3-$w; /home/user/bin/seki-heavy timeout 620 pnpm -s sonda /tmp/claude-0/s/999399459739/scratchpad/v-obe3-z2.ts --no-lock --timeout 600 --out $O/z2-$w > $O/z2-$w.log 2>&1; done; echo KONIEC > $O/z2.koniec
