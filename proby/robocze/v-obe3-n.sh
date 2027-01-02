export VITEST_MAX_WORKERS=2 V_MODE=szpara V_SEEDS=101,211,307,401 V_N=2,3,4,5,6
O=/tmp/claude-0/s/999399459739/scratchpad/v-obe3-out
for yw in 0.06 0.16; do for w in h b; do cd /tmp/claude-0/s/999399459739/scratchpad/v-obe3-$w; V_YW=$yw /home/user/bin/seki-heavy timeout 620 pnpm -s sonda /tmp/claude-0/s/999399459739/scratchpad/v-obe3-n.ts --no-lock --timeout 600 --out $O/n-$w-$yw > $O/n-$w-$yw.log 2>&1; done; done
echo KONIEC > $O/n.koniec
