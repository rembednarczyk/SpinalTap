#!/bin/bash
# mierz.sh <worktree> <etykieta> <zestaw:części ...>: dwa biegi vitest naraz w jednym miejscu kolejki; zestaw "new" = calls z V_NEW
D=/tmp/claude-0/s/999399459739/scratchpad/radiowoz-zawracanie; W=$1; L=$2; shift 2; mkdir -p $D/$L; cd $W || exit 1
one() { T=zz-rz-$1-$2-$3-$$; cp $D/zz.ts packages/sim/test/$T.test.ts; rm -f $D/$1/$2-$3.jsonl; set_=$2; new=; [ $2 = new ] && { set_=calls; new=1; }
 V_NEW=$new V_SET=$set_ V_PART=$3/$4 V_OUT=$D/$1/$2-$3.jsonl VITEST_MAX_WORKERS=1 timeout 850 pnpm exec vitest run packages/sim/test/$T.test.ts > $D/$1/$2-$3.log 2>&1; echo "$2-$3 rc $? $(date +%T)" >> $D/$1/gotowe; rm -f packages/sim/test/$T.test.ts; }
export -f one; export D
jobs_=(); for a in "$@"; do s=${a%%:*}; q=${a##*:}; for ((p=0;p<q;p++)); do jobs_+=("$s $p $q"); done; done
for ((i=0;i<${#jobs_[@]};i+=2)); do
  a=${jobs_[$i]}; b=${jobs_[$((i+1))]:-}
  /home/user/bin/seki-heavy timeout 880 bash -c "one $L $a & ${b:+one $L $b &} wait"
done
echo KONIEC >> $D/$L/gotowe
