#!/bin/bash
# fetch.sh <out> <url>: up to 4 tries on a dropped connection, never after an HTTP answer
for i in 1 2 3 4; do code=$(curl -s -m 60 -A 'SekiSenshi-topo/1.0' -o "$1" -w '%{http_code}' "$2"); if [ "$code" != 000 ]; then echo "$code"; [ "$code" = 200 ] || exit 1; exit 0; fi; sleep $((i*3)); done; echo 000; exit 1
