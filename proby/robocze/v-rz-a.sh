S=/tmp/claude-0/s/999399459739/scratchpad; H=/home/user/bin/seki-heavy
$H timeout 890 bash -c "$S/v-rz-run.sh h vput 0/2 & $S/v-rz-run.sh b vput 0/2 & wait"
$H timeout 890 bash -c "$S/v-rz-run.sh h vput 1/2 & $S/v-rz-run.sh b vput 1/2 & wait"
$H timeout 890 bash -c "$S/v-rz-run.sh h vcalls 0/1 & $S/v-rz-run.sh b vcalls 0/1 & wait"
echo KONIEC-A >> $S/v-rz-out/gotowe
