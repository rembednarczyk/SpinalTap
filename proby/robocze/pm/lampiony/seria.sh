#!/bin/bash
# seria.sh <dist> <out> <listy...>
L=/tmp/claude-0/s/999399459739/scratchpad/pm/lampiony; D=$1; O=$2; shift 2
for n in "$@"; do $L/run.sh $L/$n.json $D $O-$n; done; echo koniec >> $O-seria.log
