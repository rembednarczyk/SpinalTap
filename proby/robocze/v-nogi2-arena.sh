#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad
for w in wt main; do mkdir -p $S/v-nogi2-ar-$w; cd $S/v-nogi2-$w; NOGI_OUT=$S/v-nogi2-ar-$w NOGI_SYT='pad-*' VITEST_MAX_WORKERS=1 NODE_OPTIONS=--max-old-space-size=6000 timeout 400 pnpm exec vitest run packages/app/test/v-nogi2-arena.test.ts 2>&1 | grep -E "Tests|Error:" | head -4; done
