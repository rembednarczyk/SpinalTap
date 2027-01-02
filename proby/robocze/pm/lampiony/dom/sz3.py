import subprocess,re
W='/home/user/SpinalTap/.claude/worktrees/lampiony/';p=W+'packages/engine/src/renderer/mapcity/lantern-lines.ts';t=W+'packages/engine/test/lantern-lines.test.ts'
import signal; signal.signal(signal.SIGTERM, lambda *a: (_ for _ in ()).throw(KeyboardInterrupt()))
s=open(p).read();ts=open(t).read();OLD='[296.77, 7.43, -69.35, 295.94, 5.85, -91.77, 0, -105.9, 77.9, 1.575]';assert OLD in s
O2='[297.01, 7.48, -69.42, 299.37, 5.91, -92.5, 3, -105.9, 77.9]';assert O2 in s
try:
    open(t,'w').write(ts.replace('[14, 1.575]','[14, 2]').replace('    expect(mean("before")).toBeGreaterThan(3);','    process.stdout.write("HID " + mean("after") + " " + mean("before") + "\\n");\n    expect(mean("before")).toBeGreaterThan(3);').replace('expect(each).toBeGreaterThan(0.45);','process.stdout.write("OFF " + each + " " + cord + "\\n");\n    expect(each).toBeGreaterThan(0.45);'))
    for row in ('[297.35, 7.08, -69.51, 296.14, 5.5, -91.81, 0, -105.9, 77.9, 2]',):
        for d,y in ((0,7.68),(.07,7.68),(0,7.6),(-.2,7.68)):
            r2=f'[{297.01+d*.9617:.2f}, {y}, {-69.42-d*.274:.2f}, 299.37, 5.91, -92.5, 3, -105.9, 77.9]'
            open(p,'w').write(s.replace(OLD,row).replace(O2,r2))
            o=subprocess.run('VITEST_MAX_WORKERS=2 timeout 100 pnpm exec vitest run packages/engine/test/lantern-lines.test.ts',shell=True,cwd=W,capture_output=True,text=True).stdout
            print(row,r2,re.findall(r'(?:HID|OFF) ([\d.]{5})\d* ([\d.]{5})',o),re.findall(r'× (.{45})',o),flush=True)
except KeyboardInterrupt: pass
finally: open(p,'w').write(s);open(t,'w').write(ts)
