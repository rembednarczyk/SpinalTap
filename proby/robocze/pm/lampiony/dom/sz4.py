import subprocess,re
W='/home/user/SpinalTap/.claude/worktrees/lampiony/';p=W+'packages/engine/src/renderer/mapcity/lantern-lines.ts';t=W+'packages/engine/test/lantern-lines.test.ts'
import signal; signal.signal(signal.SIGTERM, lambda *a: (_ for _ in ()).throw(KeyboardInterrupt()))
s=open(p).read();ts=open(t).read();OLD='[296.77, 7.43, -69.35, 295.94, 5.85, -91.77, 0, -105.9, 77.9, 1.575]';assert OLD in s
O2='[297.01, 7.48, -69.42, 299.37, 5.91, -92.5, 3, -105.9, 77.9]';assert O2 in s
try:
    TS=(ts.replace('[14, 1.575]','[14, 2]').replace('    expect(mean("before")).toBeGreaterThan(3);','    process.stdout.write("HID " + mean("after") + " " + mean("before") + "\\n");\n    expect(mean("before")).toBeGreaterThan(3);').replace('expect(each).toBeGreaterThan(0.45);','process.stdout.write("OFF " + each + " " + cord + "\\n");\n    expect(each).toBeGreaterThan(0.45);'))
    import random,sys; sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/pm/lampiony/dom'); from kand import ok
    random.seed(5); k=0
    while k<22:
        un,us,a,fi=round(random.uniform(.5,.75),2),round(random.uniform(.05,.35),2),round(random.uniform(6.98,7.1),2),random.choice((1.9,1.95,2,2.05)); d,y=round(random.uniform(.05,.25),2),round(random.uniform(7.6,7.7),2)
        l,yy,lam=ok(un,us,a,5.5,fi)
        if not(yy[2]<=115 and yy[3]<=107) or any(540-r<x<685+r and 70-r<q<262+r for x,q,r in lam): continue
        k+=1; row='['+', '.join(str(round(v,2)) for v in l)+f', {fi}]'; open(t,'w').write(TS.replace('[14, 2]',f'[14, {fi}]'))
        if 1:
            r2=f'[{297.01+d*.9617:.2f}, {y}, {-69.42-d*.274:.2f}, 299.37, 5.91, -92.5, 3, -105.9, 77.9]'
            open(p,'w').write(s.replace(OLD,row).replace(O2,r2))
            o=subprocess.run('VITEST_MAX_WORKERS=2 timeout 100 pnpm exec vitest run packages/engine/test/lantern-lines.test.ts',shell=True,cwd=W,capture_output=True,text=True).stdout
            print(row,r2,re.findall(r'(?:HID|OFF) ([\d.]{5})\d* ([\d.]{5})',o),re.findall(r'× (.{45})',o),flush=True)
            if not re.findall(r'× ',o): break
except KeyboardInterrupt: pass
finally: open(p,'w').write(s);open(t,'w').write(ts)
