#!/bin/bash
# H (hunt by the rows) with one line of the change broken
S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-poscig-baza; export VITEST_MAX_WORKERS=2; F=packages/sim/src/systems/police-stages.ts
cp $S/v-poscig-sonda2.test.ts packages/sim/test/zz-v.test.ts; rm -f packages/sim/test/zz-v2.test.ts
git checkout -q a17897c33 -- packages/sim/src
one() { git checkout -q a17897c33 -- $F; python3 -I -c "
import sys;f,a,b=sys.argv[1:];s=open(f).read();assert s.count(a)==1;open(f,'w').write(s.replace(a,b))" $F "$2" "$3"
 rm -f $S/v-poscig-$1-H.txt; V_MODE=H V_OUT=$S/v-poscig-$1-H.txt timeout 280 pnpm exec vitest run packages/sim/test/zz-v.test.ts > $S/v-poscig-$1-H.log 2>&1; }
one m5 "u.along, parked, aside, BRAKE_LAG" "u.along, call ? parked : [], aside, BRAKE_LAG"
one m6 "const over = overForParked(car, u.path, u.along, parked) ||" "const over = (call ? overForParked(car, u.path, u.along, parked) : 0) ||"
one m7 "call || beside < Infinity)" "call)"
echo koniec > $S/v-poscig-koniec-HM
