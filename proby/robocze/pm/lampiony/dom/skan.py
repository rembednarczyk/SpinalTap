import subprocess,re,sys,os
W='/home/user/SpinalTap/.claude/worktrees/lampiony/';p=W+'packages/engine/src/renderer/mapcity/lantern-lines.ts';t=W+'packages/engine/test/lantern-lines.test.ts'
s=open(p).read();ts=open(t).read()
OLD='[296.77, 7.43, -69.35, 295.94, 5.85, -91.77, 0, -105.9, 77.9, 1.575]';assert OLD in s
try:
    open(t,'w').write(ts.replace('    expect(mean("before")).toBeGreaterThan(3);','    process.stdout.write("HID " + mean("after") + " " + mean("before") + "\\n");\n    expect(mean("before")).toBeGreaterThan(3);'))
    for v in sys.argv[1:]:
        a,b,f=v.split(',');open(p,'w').write(s.replace(OLD,f'[296.77, {a}, -69.35, 295.94, {b}, -91.77, 0, -105.9, 77.9, {f}]'))
        o=subprocess.run('VITEST_MAX_WORKERS=2 timeout 200 pnpm exec vitest run packages/engine/test/lantern-lines.test.ts',shell=True,cwd=W,capture_output=True,text=True).stdout
        print(v,re.findall(r'HID (.*)',o),re.findall(r'× (.{60})',o),flush=True)
finally: open(p,'w').write(s);open(t,'w').write(ts)
