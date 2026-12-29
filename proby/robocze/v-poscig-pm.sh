#!/bin/bash
# P (she comes up to the point, traffic on) with one line of the change broken
S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2; G=packages/sim/src/systems/police-stages.ts; T=packages/sim/src/world/police-turn.ts
one() { cd $S/v-poscig-$1; cp $S/v-poscig-sonda2.test.ts packages/sim/test/zz-v.test.ts; git checkout -q a17897c33 -- packages/sim/src; python3 -I -c "
import sys;f,a,b=sys.argv[1:];s=open(f).read();assert s.count(a)==1;open(f,'w').write(s.replace(a,b))" $3 "$4" "$5"
 rm -f $S/v-poscig-$2-P.txt; V_MODE=P V_OUT=$S/v-poscig-$2-P.txt timeout 420 pnpm exec vitest run packages/sim/test/zz-v.test.ts > $S/v-poscig-$2-P.log 2>&1; }
(one wt m2 $G "[way, progressOn(way, car.pos.x, car.pos.z, u.along, undefined, undefined, attitude(car.q).yaw)]" "[way, u.along]"; echo k > $S/v-poscig-koniec-PM1) &
(one baza m8 $T "const off = 2 *" "const off = 0.1 *"; one baza m10 $T "o, SWEEP.room) ? 0 : SWEEP.room" "o, SWEEP.room) ? -1 : SWEEP.room") &
wait; echo k > $S/v-poscig-koniec-PM
