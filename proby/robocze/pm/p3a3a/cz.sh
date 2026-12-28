L=/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3a/seria3.log; for i in $(seq 230); do [ -f $L ] && [ "$(wc -l < $L)" -ge $1 ] && break; sleep 1; done; cat $L 2>/dev/null
