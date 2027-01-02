#!/bin/bash
# eq.sh <nazwa> : pomiar w tle
K=/tmp/claude-0/s/999399459739/scratchpad/pm/upadki; rm -f $K/$1.done; $K/e.sh $1.json > $K/$1.log 2>&1; echo ok > $K/$1.done
