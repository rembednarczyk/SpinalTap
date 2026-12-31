#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad
for d in po przed; do cd $S/v-schody3-$d; VITEST_MAX_WORKERS=2 pnpm sonda $S/v-schody3/v-chod.ts --timeout 800 --out $S/v-schody3/chod-$d > $S/v-schody3/chod-$d.log 2>&1; echo "chod $d $?" >> $S/v-schody3/chod.stan; done
