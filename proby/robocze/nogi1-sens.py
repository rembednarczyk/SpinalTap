import subprocess,sys,json,os
S='/tmp/claude-0/s/999399459739/scratchpad/';W='/home/user/SpinalTap/.claude/worktrees/nogi/'
C=W+'packages/engine/src/renderer/clips/cut-blow.ts'
src=open(C).read()
M={'base':None,'SHORTx3':('const SHORT = 0.25;','const SHORT = 0.75;'),'WAITSx.5':('const WAITS = 0.2;','const WAITS = 0.1;'),'HEAD0':('const HEAD = 1;','const HEAD = 0;'),'HEAD3':('const HEAD = 1;','const HEAD = 3;'),
'gait':(' || Math.abs(speed - s.speed) > GAIT) return "now";',') return "now";'),'cover':('(rig.stagger > 0 && (low || !!rig.cover)) || ',''),'hit':('const hit = low && rig.stagger > 0 !== s.stagger > 0;','const hit = false;'),'off':('off: runs ? offBy(pose, own) : null','off: null')}
T=W+'packages/engine/test/nogi1-sens.test.ts'
open(T,'w').write(open(S+'nogi1-sens.test.ts').read())
def rd(n): return [l.split(' ') for l in open(S+'nogi1-sens-%s.txt'%n).read().split('\n')]
try:
    for n,m in M.items():
        t=src
        if m: assert src.count(m[0])==1,n; t=src.replace(*m)
        open(C,'w').write(t)
        subprocess.run(['timeout','100','pnpm','exec','vitest','run','packages/engine/test/nogi1-sens.test.ts'],cwd=W,env={**os.environ,'NOGI_OUT':S+'nogi1-sens-%s.txt'%n,'VITEST_MAX_WORKERS':'1'},stdout=subprocess.DEVNULL)
finally:
    open(C,'w').write(src); os.remove(T)
b=rd('base')
for n in M:
    if n=='base': continue
    r=[]
    for x,y in zip(b,rd(n)):
        best=(0,0)
        for k,(p,q) in enumerate(zip(x[5].split('|'),y[5].split('|'))):
            d=max(abs(float(u)-float(v)) for i,j in zip(p.split(';'),q.split(';')) for u,v in zip(i.split(','),j.split(',')))
            best=max(best,(d,k))
        r.append((best,x[0],x[1:5],y[1:5]))
    r.sort(key=lambda q:-q[0][0])
    print('##',n)
    for q in r[:7]: print('  ',q)
