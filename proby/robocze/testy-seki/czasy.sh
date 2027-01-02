#!/bin/bash
# czasy.sh <out> <file[:part...]>...
out=$1; shift
for f in "$@"; do a=${f%%:*}; p=${f#*:}; [ "$p" = "$f" ] && p=""
s=$(date +%s.%N); timeout 800 python3 -I $a ${p//,/ } > $out.last 2>&1; c=$?; e=$(date +%s.%N)
printf '%s %s kod %s %.1f s | %s\n' "$a" "$p" $c $(echo "$e-$s"|bc) "$(grep -E '^(Ran|OK|FAILED)' $out.last | tr '\n' ' ')" >> $out
[ $c = 0 ] || { echo "--- $f"; tail -40 $out.last; } >> $out.err; done
