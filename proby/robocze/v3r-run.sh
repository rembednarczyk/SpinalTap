#!/bin/bash
# v3r-run.sh <wt|main> <plik testu> <suffix> <testy...>
S=/tmp/claude-0/s/999399459739/scratchpad; w=$1; p=$2; o=$3; shift 3; cd $S/v3r-$w
for t in "$@"; do V_OUT=$S/v3r-$w-$o.txt NODE_OPTIONS=--max-old-space-size=3000 VITEST_MAX_WORKERS=1 timeout 400 pnpm exec vitest run packages/engine/test/$p -t "$t" 2>&1 | grep -E "FAIL|Tests|Error:" | head -5; done
