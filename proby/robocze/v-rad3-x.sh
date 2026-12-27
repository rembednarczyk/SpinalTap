S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-rad3-x; P=packages/sim/src/systems
cp $S/v-rad3-hunt.test.ts packages/sim/test/zz-hunt.test.ts
# X1: bez G-2136
git show origin/main:$P/traffic-player-cars.ts > $P/traffic-player-cars.ts; git show origin/main:$P/traffic-yield.ts > $P/traffic-yield.ts
rm -f $S/v-rad3-x1.out; OUT=$S/v-rad3-x1.out timeout 500 pnpm exec vitest run packages/sim/test/zz-hunt.test.ts > $S/v-rad3-x1.log 2>&1
git checkout -q -- packages/sim/src
# X2: luk tylko poza poscigiem
python3 - <<'P'
f='packages/sim/src/systems/traffic-player-cars.ts';t=open(f).read()
a='if (!way || !c.police || ';assert t.count(a)==1
t=t.replace(a,'if (!way || !c.police || tessenHunts(ctx.state.domain.heat) || ')
open(f,'w').write('import { tessenHunts } from "../world/police-chase";\n'+t)
P
rm -f $S/v-rad3-x2.out; OUT=$S/v-rad3-x2.out timeout 500 pnpm exec vitest run packages/sim/test/zz-hunt.test.ts > $S/v-rad3-x2.log 2>&1
timeout 300 pnpm exec vitest run packages/sim/test/police-unit-golden.test.ts packages/sim/test/traffic-parked-bend-street.test.ts > $S/v-rad3-x2g.log 2>&1
git checkout -q -- packages/sim/src; rm packages/sim/test/zz-hunt.test.ts; echo KONIEC
