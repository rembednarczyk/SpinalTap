#!/bin/bash
# m.sh <katalog> <nazwa> <x,z> <ziarna> [czas] [R] [seki]
R=/tmp/claude-0/s/999399459739/scratchpad/rondo; cd $1; f=packages/sim/test/zz-rondo-$2.test.ts; cp $R/zz-rondo-pomiar.test.ts $f; rm -f $R/$2.kod
[ -n "$7" ] && export SEKI=$7; P=$3 ZIARNA=$4 CZAS=${5:-60} RAD=${6:-60} WYNIK=$R/$2.txt VITEST_MAX_WORKERS=1 timeout 900 pnpm exec vitest run $f > $R/$2.log 2>&1; echo $? > $R/$2.kod; rm -f $f
