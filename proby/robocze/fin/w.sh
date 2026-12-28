L=/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3a/$1.log; for i in $(seq 11); do grep -q "^rc=" $L 2>/dev/null && break; sleep 10; done; tail -2 $L | cut -c1-160
