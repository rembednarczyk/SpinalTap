#!/bin/bash
# czek.sh <nazwa> [s]: czeka najwyżej tyle
P=/tmp/claude-0/s/999399459739/scratchpad/pm/dobycie; for i in $(seq ${2:-100}); do [ -e $P/$1.ok ] && break; sleep 1; done; [ -e $P/$1.ok ] || echo jeszcze; tail -${3:-5} $P/$1.log
