S=/tmp/claude-0/s/999399459739/scratchpad
while kill -0 $1 2>/dev/null; do sleep 2; done
bash $S/v3-rad.sh head $S/v3-rad-junc.in $S/v3-rad-junc-head.out; echo KONIEC4
