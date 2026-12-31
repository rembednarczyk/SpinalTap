#!/bin/bash
# mierz.sh <worktree> <etykieta> <zestaw:części ...>: dwa biegi vitest naraz w jednym miejscu kolejki
S=/tmp/claude-0/s/999399459739/scratchpad/radiowoz/dom; W=$1; L=$2; shift 2; mkdir -p $S/$L; cd $W || exit 1
cp $S/zz-dom.test.ts packages/sim/test/zz-dom.test.ts
one() { rm -f $S/$1/$2-$3.jsonl; V_SET=$2 V_PART=$3/$4 V_OUT=$S/$1/$2-$3.jsonl VITEST_MAX_WORKERS=1 timeout 840 pnpm exec vitest run packages/sim/test/zz-dom.test.ts > $S/$1/$2-$3.log 2>&1; echo "$2-$3 rc $? $(date +%T)" >> $S/$1/gotowe; }
export -f one; export S
jobs_=(); for a in "$@"; do s=${a%%:*}; q=${a##*:}; for ((p=0;p<q;p++)); do jobs_+=("$s $p $q"); done; done
for ((i=0;i<${#jobs_[@]};i+=2)); do
  a=${jobs_[$i]}; b=${jobs_[$((i+1))]:-}
  /home/user/bin/seki-heavy timeout 880 bash -c "one $L $a & ${b:+one $L $b &} wait"
done
echo KONIEC >> $S/$L/gotowe
