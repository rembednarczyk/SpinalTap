#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad
for d in po przed; do cd $S/v-schody3-$d; VITEST_MAX_WORKERS=2 pnpm sonda $S/v-schody3/v-stopnie.ts --timeout 600 --out $S/v-schody3/st-$d > $S/v-schody3/st-$d.log 2>&1; echo "st $d $?" >> $S/v-schody3/grunt.stan; done
