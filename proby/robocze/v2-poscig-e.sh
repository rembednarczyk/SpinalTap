#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; export S VITEST_MAX_WORKERS=1
while [ ! -f $S/v2-poscig-koniec ]; do sleep 3; done
cd $S/v2-poscig-c; git checkout -q e35092b86 -- packages/sim/src
sed -i 's/const back = hunt ? null/const back = false ? null/; s/back ?? (hunt ? input/back ?? (false ? input/' packages/sim/src/systems/police-stages.ts; git diff --stat > $S/v2-poscig-c-hunt.stat
for w in b c; do sed -i 's/      const n0 = hits.length;/      if (mode === "hunt") hunted(sim, at, 2);\n      const n0 = hits.length;/' $S/v2-poscig-$w/packages/sim/test/zz-v2.test.ts; done
one() { cd $S/v2-poscig-$1; rm -f $S/v2-poscig-$1-$2.txt; V_MODE=$2 V_DEG=$3 V_OUT=$S/v2-poscig-$1-$2.txt timeout 500 pnpm exec vitest run packages/sim/test/zz-v2.test.ts > $S/v2-poscig-$1-$2.log 2>&1; }
export -f one
/home/user/bin/seki-heavy timeout 550 bash -c 'one b hunt 40 & one c hunt 40 & wait'
echo koniec > $S/v2-poscig-koniec2
