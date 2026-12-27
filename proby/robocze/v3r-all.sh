S=/tmp/claude-0/s/999399459739/scratchpad
$S/v3r-run.sh wt v-nogi2-sonda.test.ts reg "stop$" "gait" "slow" "cios w klatce zatrzymania" "cios 1-4 klatki" > $S/v3r-reg1.log 2>&1 &
$S/v3r-run.sh wt v-nogi2-sonda.test.ts reg "zatrzymanie w ciosie" "ze stania i kombinacja" "trafiony w ciosie" "oslona drugie" "ranny za oslone" "kucniecie przy" "postawa" "galka pada" "kucki cios" > $S/v3r-reg2.log 2>&1 &
wait; echo done >> $S/v3r-reg2.log
