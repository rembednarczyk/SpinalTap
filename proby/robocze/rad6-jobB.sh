S=/tmp/claude-0/s/999399459739/scratchpad
while [ $(grep -c rc $S/rad6-jobA.log) -lt 2 ]; do sleep 3; done
export WT=$S/rad6-head P_CRS=1 P_ALW=1
P_TS=0.8 $S/rad6-run.sh v v-80 tr
P_TS=0.7 $S/rad6-run.sh v v-70 tr
P_TS=0.9 bash $S/rad6-hunt.sh A
