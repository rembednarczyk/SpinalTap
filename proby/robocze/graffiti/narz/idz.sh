#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad/graffiti/narz; rm -f $S/plan.wynik; touch $S/plan.go; for i in $(seq 1 100); do sleep 1; [ -f $S/plan.wynik ] && break; done; cat $S/plan.wynik; echo
