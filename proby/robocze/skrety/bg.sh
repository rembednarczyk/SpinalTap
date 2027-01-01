#!/bin/bash
# bg.sh <nazwa> <testy...>: w tle, kod w <nazwa>.kod
S=/tmp/claude-0/s/999399459739/scratchpad/skrety; n=$1; shift
rm -f $S/$n.kod
( $S/v.sh "$@" > $S/$n.log 2>&1; echo $? > $S/$n.kod ) &
echo $! > $S/$n.pid
