#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad
for d in po przed; do cd $S/v-schody3-$d; VITEST_MAX_WORKERS=2 pnpm sonda $S/v-schody3/v-kraw.ts --timeout 300 --out $S/v-schody3/kraw-$d > $S/v-schody3/kraw-$d.log 2>&1; echo "kraw $d $?" >> $S/v-schody3/pad.stan; done
