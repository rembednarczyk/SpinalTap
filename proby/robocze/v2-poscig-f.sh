#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; export S VITEST_MAX_WORKERS=1
while [ ! -f $S/v2-poscig-koniec2 ]; do sleep 3; done
(cd $S/v2-poscig-c && git checkout -q origin/main -- packages/sim/src && git diff HEAD --stat > $S/v2-poscig-c-base.stat)
for w in b c; do python3 -I - $S/v2-poscig-$w/packages/sim/test/zz-v2.test.ts <<'P'
import sys
f=sys.argv[1]; s=open(f).read()
a='      sim.step(EMPTY_INPUT);'
assert s.count(a)==1
s=s.replace(a,'''      let inp: any = EMPTY_INPUT;
      if (mode === "walk" && stands && c) { const nx = c.position!.x + 2.3 * Math.sin(c.yaw!), nz = c.position!.z + 2.3 * Math.cos(c.yaw!); me.yaw = Math.atan2(nx - me.position.x, nz - me.position.z); const g = Math.hypot(nx - me.position.x, nz - me.position.z); go = g > 2.2 ? true : g < 1.2 ? false : go; if (go) inp = { ...EMPTY_INPUT, moveZ: 1 }; walked = Math.max(walked, Math.hypot(me.position.x - at.x, me.position.z - at.z)); }
      sim.step(inp);''')
s=s.replace('let done = false;','let done = false; let go = false; let walked = 0;',1)
s=s.replace('back.push(h.other === null ? "wall" : "car")','back.push((h.other === null ? "wall" : "car") + Math.round(h.energy) + (h.vehicleId === c.id ? "own" : "their") + "@" + f2(v))')
s=s.replace('.map((h) => (h.other === null ? "wall" : "car")), hp:','.map((h) => (h.other === null ? "wall" : "car") + Math.round(h.energy)), walked: f2(walked), hp:')
open(f,'w').write(s)
P
done
one() { cd $S/v2-poscig-$1; rm -f $S/v2-poscig-$1-$2.txt; V_ONLY=5,6,7,9,10,11 V_MODE=$2 V_DEG=$3 V_OUT=$S/v2-poscig-$1-$2.txt timeout 400 pnpm exec vitest run packages/sim/test/zz-v2.test.ts > $S/v2-poscig-$1-$2.log 2>&1; }
export -f one
/home/user/bin/seki-heavy timeout 850 bash -c 'one b walk 130 & one c walk 130 & wait; one b herd 130 & one c herd 130 & wait'
echo koniec > $S/v2-poscig-koniec3
