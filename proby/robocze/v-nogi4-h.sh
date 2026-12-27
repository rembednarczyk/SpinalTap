T=/tmp/claude-0/s/999399459739/scratchpad/v-nogi4-t.sh; S=/tmp/claude-0/s/999399459739/scratchpad
P='^(stop|gait|cios w klatce zatrzymania|zatrzymanie w ciosie|oslona drugie trafienie|kucniecie przy zatrzymaniu|kucki cios)$'
$T wt v-nogi2-sonda sonda2 x "$P" & $T old v-nogi2-sonda sonda2 x "$P" & wait
