#!/bin/bash
# c1.sh <czemu|oska> <nazwa> <P>
R=/tmp/claude-0/s/999399459739/scratchpad/rondo; cp "$R/$1.test.ts" "$R/exp/packages/sim/test/zz-rondo-$2.test.ts"; cd $R/exp; P=$3 WYNIK=$R/r2/$2.txt VITEST_MAX_WORKERS=1 timeout 110 pnpm exec vitest run packages/sim/test/zz-rondo-$2.test.ts > $R/r2/$2.log 2>&1; rm -f "/tmp/claude-0/s/999399459739/scratchpad/rondo/exp/packages/sim/test/zz-rondo-$2.test.ts"
