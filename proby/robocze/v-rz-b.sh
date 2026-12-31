S=/tmp/claude-0/s/999399459739/scratchpad; H=/home/user/bin/seki-heavy
until grep -q KONIEC-A $S/v-rz-out/gotowe; do sleep 5; done
export F=radiowoz-zawracanie/luk4.ts
$H timeout 890 bash -c "($S/v-rz-run.sh h sam 0/1; $S/v-rz-run.sh h ona 0/1) & ($S/v-rz-run.sh b sam 0/1; $S/v-rz-run.sh b ona 0/1) & wait"
echo KONIEC-B >> $S/v-rz-out/gotowe
