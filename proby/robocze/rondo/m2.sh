#!/bin/bash
# m2.sh <main|exp> <nazwa> <x,z> <ziarna> [seki]; WAR z otoczenia
R=/tmp/claude-0/s/999399459739/scratchpad/rondo; cd $R/$1; f=packages/sim/test/zz-rondo-$2.test.ts; cp $R/pomiar2.test.ts $f; rm -f $R/r2/$2.kod; mkdir -p $R/r2
[ -n "$5" ] && export SEKI=$5
P=$3 ZIARNA=$4 CZAS=${CZAS:-60} RAD=60 WYNIK=$R/r2/$2.txt VITEST_MAX_WORKERS=1 /home/user/bin/seki-heavy timeout 880 pnpm exec vitest run $f > $R/r2/$2.log 2>&1; echo $? > $R/r2/$2.kod; rm -f $f
