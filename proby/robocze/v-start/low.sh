#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad/v-start
cp $S/low.ts $S/$1/packages/engine/test/v-low.test.ts
cd $S/$1 && MEMO=$2 OUT=$S/low-$1-m$2-$3.json timeout 200 pnpm exec vitest run packages/engine/test/v-low.test.ts --maxWorkers=1 2>&1 | grep -E "Error|passed|failed" | head -4
