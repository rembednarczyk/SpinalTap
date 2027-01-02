import sys; sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/pm/lampiony/dom')
import signal; signal.signal(signal.SIGTERM, lambda *a: (_ for _ in ()).throw(KeyboardInterrupt()))
from kand import ok
import itertools,subprocess,re
W='/home/user/SpinalTap/.claude/worktrees/lampiony/';p=W+'packages/engine/src/renderer/mapcity/lantern-lines.ts';t=W+'packages/engine/test/lantern-lines.test.ts'
s=open(p).read();ts=open(t).read();OLD='[296.77, 7.43, -69.35, 295.94, 5.85, -91.77, 0, -105.9, 77.9, 1.575]';assert OLD in s
C=[]
for un,us,a,b,f in itertools.product((0,.1,.2),(.3,.45,.6,.75),(6.95,7.08,7.25),(5.5,),(1.9,2.0,2.1)):
    l,y,lam=ok(un,us,a,b,f)
    below=y[0]>=224; above=y[2]<=120 and y[3]<=109 and y[0]>-20
    if not(below or above) or any(535-r<x<690+r and 70-r<yy<262+r for x,yy,r in lam): continue
    C.append((abs(un)+abs(us)+abs(a-7.08)*2+abs(b-5.5)*2+abs(un),un,us,a,b,f,below,l,y,lam))
C.sort(key=lambda c:c[0]);print(len(C))
try:
    open(t,'w').write(re.sub(r'\[14, 1\.575\]','[14, expect.any(Number)]',ts).replace('    expect(mean("before")).toBeGreaterThan(3);','    process.stdout.write("HID " + mean("after") + " " + mean("before") + "\\n");\n    expect(mean("before")).toBeGreaterThan(3);').replace('first === 0.8 ? []','first === 0.8 && i !== 14 ? []'))
    good=0
    for c in C[:26]:
        l=c[7];row='['+', '.join(str(round(x,2)) for x in l)+f', {c[5]}]'
        open(p,'w').write(s.replace(OLD,row))
        o=subprocess.run('VITEST_MAX_WORKERS=2 timeout 100 pnpm exec vitest run packages/engine/test/lantern-lines.test.ts',shell=True,cwd=W,capture_output=True,text=True).stdout
        bad=re.findall(r'× (.{45})',o);print(c[1:7],row,c[8],c[9],re.findall(r'HID ([\d.]{6})',o),bad,flush=True)
        good+=not bad
        if good>=3: break
except KeyboardInterrupt: pass
finally: open(p,'w').write(s);open(t,'w').write(ts)
