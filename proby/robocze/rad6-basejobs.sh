S=/tmp/claude-0/s/999399459739/scratchpad; export WT=$S/rad6-base
$S/rad6-run.sh m m-base; head -4 $S/v-rad5-a.in > $S/rad6-chk.in; $S/rad6-run.sh chk chk-base
