#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad
cd $S/v-schody3-po; VITEST_MAX_WORKERS=2 pnpm sonda $S/v-schody3/v-stopnie2.ts --timeout 600 --out $S/v-schody3/st2-po > $S/v-schody3/st2.log 2>&1; echo "st2 $?" >> $S/v-schody3/chod.stan
for d in po przed; do cd $S/v-schody3-$d; VITEST_MAX_WORKERS=2 pnpm sonda $S/v-schody3/v-chod3.ts --timeout 800 --out $S/v-schody3/chod3-$d > $S/v-schody3/chod3-$d.log 2>&1; echo "chod3 $d $?" >> $S/v-schody3/chod.stan; done
