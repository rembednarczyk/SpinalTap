T=/tmp/claude-0/s/999399459739/scratchpad/v-nogi4-t.sh
n=0; for P in 'zatrzymanie w ciosie' 'oslona drugie trafienie' 'kucki cios' 'kucniecie przy zatrzymaniu'; do n=$((n+1)); $T wt v-nogi2-sonda s2$n x "$P" & $T old v-nogi2-sonda s2$n x "$P" & wait; done
echo KONIEC-I >> /tmp/claude-0/s/999399459739/scratchpad/v-nogi4-run.log
