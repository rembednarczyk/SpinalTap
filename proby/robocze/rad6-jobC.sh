S=/tmp/claude-0/s/999399459739/scratchpad
while [ $(grep -c rc $S/rad6-jobB.log) -lt 6 ]; do sleep 3; done
export WT=$S/rad6-head P_CRS=1 P_ALW=0 P_TS=0.9
$S/rad6-run.sh v v-W tr
$S/rad6-run.sh a a-W
