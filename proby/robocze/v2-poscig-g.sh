#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; export S VITEST_MAX_WORKERS=1
while [ ! -f $S/v2-poscig-koniec3 ]; do sleep 3; done
cd $S/v2-poscig-c; git checkout -q e35092b86 -- packages/sim/src
sed -i 's/const back = hunt ? null/const back = false ? null/; s/back ?? (hunt ? input/back ?? (false ? input/' packages/sim/src/systems/police-stages.ts; git diff --stat HEAD > $S/v2-poscig-c-hunt.stat
one() { cd $S/v2-poscig-$1; rm -f $S/v2-poscig-$1-R.txt; V_OUT=$S/v2-poscig-$1-R.txt timeout 500 pnpm exec vitest run packages/sim/test/zz-v3.test.ts > $S/v2-poscig-$1-R.log 2>&1; }
export -f one
/home/user/bin/seki-heavy timeout 550 bash -c 'one b & one c & wait'
echo koniec > $S/v2-poscig-koniec4
