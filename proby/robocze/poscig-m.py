import subprocess
st='packages/sim/src/systems/police-stages.ts'; tu='packages/sim/src/world/police-turn.ts'
M=[(st,'if (way !== u.path) [','if (true) ['),(st,'const parked = u.aside === 0 ?','const parked = true ?'),
(st,'besideSpeed(car, u.path, u.along, aside, call ?','besideSpeed(car, u.path, 0, aside, call ?'),(st,'aside, call ? [...near','aside, true ? [...near'),
(st,'chord, call && (','chord, true && ('),(st,')), call || beside < Infinity',')), true || beside < Infinity'),(st,'sweepClear(car, u.path, u.along,','sweepClear(car, u.path, 0,'),(st,'(hunt ? input : sweep','(true ? input : sweep'),
(tu,'meets(o, tail, 0, half.x','meets(o, tail, 1, half.x')]
import sys
for f,a,b in M[int(sys.argv[1]):int(sys.argv[2])]:
    s=open(f).read(); assert s.count(a)==1,a
    open(f,'w').write(s.replace(a,b))
    try: r=subprocess.run('VITEST_MAX_WORKERS=2 timeout 200 pnpm exec vitest run packages/sim/test/police-parked-cars.test.ts 2>&1 | grep -E "×|FAIL|Tests " | head -5',shell=True,capture_output=True,text=True).stdout
    finally: open(f,'w').write(s)
    print('##',b); print(r,flush=True)
