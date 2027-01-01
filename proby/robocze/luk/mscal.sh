#!/bin/bash
# m.sh <nazwa> <x,z> <ziarna> [czas] [R] [seki]; MAIN=1: reguła wyłączona
L=/tmp/claude-0/s/999399459739/scratchpad/luk; cd /tmp/claude-0/s/999399459739/scratchpad/luk/scal; f=packages/sim/test/zz-luk-$1.test.ts; cp $L/pomiar.test.ts $f; rm -f $L/$1.kod
[ -n "$6" ] && export SEKI=$6; P=$2 ZIARNA=$3 CZAS=${4:-60} RAD=${5:-60} WYNIK=$L/$1.txt VITEST_MAX_WORKERS=1 /home/user/bin/seki-heavy timeout 840 pnpm exec vitest run $f > $L/$1.log 2>&1; echo $? > $L/$1.kod; rm -f $f
