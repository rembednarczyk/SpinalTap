S=/tmp/claude-0/s/999399459739/scratchpad; export WT=$S/rad6-head
while [ $(grep -c rc $S/rad6-jobD.log) -lt 3 ]; do sleep 2; done
bash $S/rad6-sync.sh
