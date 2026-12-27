import subprocess,sys,json,os
S='/tmp/claude-0/s/999399459739/scratchpad/';W='/home/user/SpinalTap/.claude/worktrees/nogi/'
C=W+'packages/engine/src/renderer/clips/cut-blow.ts'
src=open(C).read()
M={'base':None,'WAITSx.5':('const WAITS = 0.2;','const WAITS = 0.1;'),'HEAD0':('const HEAD = 1;','const HEAD = 0;'),'HEAD3':('const HEAD = 1;','const HEAD = 3;'),'cover':('(rig.stagger > 0 && (low || !!rig.cover)) || ','')}
T=W+'packages/engine/test/nogi1-fuzz.test.ts'
open(T,'w').write(open(S+'nogi1-fuzz.test.ts').read())
def rd(n): return [l.split(' ') for l in open(S+'nogi1-fuzz-%s.txt'%n).read().split('\n')]
try:
    for n,m in M.items():
        t=src
        if m: assert src.count(m[0])==1,n; t=src.replace(*m)
        open(C,'w').write(t)
        o=subprocess.run(['timeout','110','pnpm','exec','vitest','run','packages/engine/test/nogi1-fuzz.test.ts'],cwd=W,env={**os.environ,'NOGI_OUT':S+'nogi1-fuzz-%s.txt'%n,'VITEST_MAX_WORKERS':'1'},capture_output=True,text=True)
        if o.returncode: print(n,o.stdout[-1500:]); break
finally:
    open(C,'w').write(src); os.remove(T)
b=rd('base')
for n in M:
    if n=='base': continue
    r=[]
    for x,y in zip(b,rd(n)):
        for k,(p,q) in enumerate(zip(x[5].split('|'),y[5].split('|'))):
            d=max(abs(float(u)-float(v)) for i,j in zip(p.split(';'),q.split(';')) for u,v in zip(i.split(','),j.split(',')))
            if d>8: r.append((k,x,y)); break
    print('##',n,len(r))
    for k,x,y in r[:6]:
        print('  frame',k,x[0]);
        for i,c in ((2,'head'),(3,'legs'),(4,'arms')): print('    ',c,x[i].split(',')[max(0,k-1):k+8],y[i].split(',')[max(0,k-1):k+8])
