H=/home/user/bin/seki-heavy
while kill -0 18540 2>/dev/null; do sleep 3; done
for w in po main; do $H bash /tmp/claude-0/s/999399459739/scratchpad/v3-run.sh v3-$w v3-pelny v3-pelny-$w.txt seki,mei,hina,hana ume,tetsu,kaito,kurosawa V_SEEDS=1,7; done
$H bash /tmp/claude-0/s/999399459739/scratchpad/v3-run.sh v3-po v-rece-bron v3-bron-po.json seki "" V_X=1
$H bash /tmp/claude-0/s/999399459739/scratchpad/v3-run.sh v3-po v-rece-kurtki v3-kurtki-po.txt seki "" V_X=1
for i in 0 6 12 18 24 30; do $H timeout 1500 python3 -u /tmp/claude-0/s/999399459739/scratchpad/v3-mut.py $i $((i+6)); done
echo seria2 koniec
