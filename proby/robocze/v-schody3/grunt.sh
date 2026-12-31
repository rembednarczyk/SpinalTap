#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad
for d in po przed; do cd $S/v-schody3-$d; VITEST_MAX_WORKERS=2 pnpm sonda $S/v-schody3/v-grunt.ts --timeout 600 --out $S/v-schody3/grunt-$d > $S/v-schody3/grunt-$d.log 2>&1; echo "grunt $d $?" >> $S/v-schody3/grunt.stan; done
for d in po przed; do cd $S/v-schody3-$d; cp $S/schody3/slad.test.ts packages/sim/test/v-slad.test.ts; mkdir -p $S/v-schody3/slad-$d; SLAD_SCENY=merge,patrol,avenue,market,trolley,bend,comings,slowed,siren,passers,far,noway SLAD_OUT=$S/v-schody3/slad-$d VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 800 pnpm exec vitest run packages/sim/test/v-slad.test.ts > $S/v-schody3/slad-$d.log 2>&1; echo "slad $d $?" >> $S/v-schody3/grunt.stan; rm packages/sim/test/v-slad.test.ts; done
