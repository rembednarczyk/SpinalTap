#!/bin/bash
cd /tmp/claude-0/s/999399459739/scratchpad/v-start
for d in przed po; do cp sonda.ts $d/packages/engine/test/v-start-sonda.test.ts; (cd $d; PTS='[["neonkoi",319.6,-64.9]]' OUT=../koi-$d.json timeout 200 pnpm exec vitest run packages/engine/test/v-start-sonda.test.ts --maxWorkers=1 2>&1 | grep -E "passed|failed" | head -1); cat koi-$d.json | tr -d '\n '; echo; done
