#!/bin/bash
# opt6.sh <droga> <wzor> <s> <start|-> <ziarna...>: równolegle
D=/tmp/claude-0/s/999399459739/scratchpad/pm/dobycie; cd $D; w=$1; z=$2; t=$3; st=$4; shift 4; rm -f o7-$w.ok
for s in "$@"; do ( [ "$st" != - ] && export WAYTRY=$w:$st; exec timeout $((t+60)) node h/out/main.mjs t2 "$z" opt $w $t ${SH-1} $s > o7-$w-$s.txt 2>&1 ) & done; wait; touch o7-$w.ok
