#!/bin/bash
# tlo.sh <nazwa> <polecenie...>: w tle z logiem i znacznikiem końca
P=/tmp/claude-0/s/999399459739/scratchpad/pm/dobycie; n=$1; shift; rm -f $P/$n.ok; (setsid "$@" > $P/$n.log 2>&1 < /dev/null; echo "rc=$?" >> $P/$n.log; touch $P/$n.ok) > /dev/null 2>&1 &
