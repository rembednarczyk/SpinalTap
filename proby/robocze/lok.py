import subprocess
P='packages/engine/src/npr/'
for f,a,b in [('neon-air.ts','from: [32, 46]','from: [44, 46]'),('neon-air.ts','from: [32, 46]','from: [32, 36]'),('neon-air.ts','to: [88, 104]','to: [100, 104]'),('neon-field.ts','by === "neon" && s.n','true && s.n')]:
    s=open(P+f).read(); assert s.count(a)==1,(a,s.count(a))
    try:
        open(P+f,'w').write(s.replace(a,b))
        r=subprocess.run('VITEST_MAX_WORKERS=1 timeout 60 pnpm exec vitest run packages/engine/test/wet-light.test.ts 2>&1 | grep Tests',shell=True,capture_output=True,text=True).stdout
    finally: open(P+f,'w').write(s)
    print(b,r.strip()[:80])
