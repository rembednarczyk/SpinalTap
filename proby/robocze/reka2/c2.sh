R=/tmp/claude-0/s/999399459739/scratchpad/reka2
while kill -0 $(cat $R/przed.pid) 2>/dev/null; do sleep 3; done
bash $R/run.sh po $R/po-wt "a b c rs al"
