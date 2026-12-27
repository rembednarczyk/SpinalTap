S=/tmp/claude-0/s/999399459739/scratchpad
for j in "stop wt main" "walk wt main"; do set -- $j; for w in $2 $3; do $S/v-nogi3-run.sh $w $1 & done; wait; done
$S/v-nogi3-run.sh old walk
